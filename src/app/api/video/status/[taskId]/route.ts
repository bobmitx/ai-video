import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

interface AudioSettings {
  enabled: boolean
  narrationText?: string
  voice?: string
  speed?: number
  volume?: number
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const { taskId } = await params

    if (!taskId) {
      return NextResponse.json(
        { error: 'Task ID is required' },
        { status: 400 }
      )
    }

    // Get audio settings from query parameters
    const { searchParams } = new URL(request.url)
    const audioEnabled = searchParams.get('audioEnabled') === 'true'
    const narrationText = searchParams.get('narrationText') || ''
    const voice = searchParams.get('voice') || 'tongtong'
    const speed = parseFloat(searchParams.get('speed') || '1.0')
    const volume = parseFloat(searchParams.get('volume') || '1.0')

    const audioSettings: AudioSettings = {
      enabled: audioEnabled,
      narrationText,
      voice,
      speed,
      volume
    }

    // Initialize the ZAI SDK
    const zai = await ZAI.create()

    // Check if this is a master task ID (for multi-clip videos)
    const isMasterTask = taskId.startsWith('master_')

    if (isMasterTask) {
      // For master tasks, we need to check all sub-tasks
      // The sub-task IDs are passed as comma-separated query parameter
      const subTaskIds = searchParams.get('subTaskIds')?.split(',') || []
      
      if (subTaskIds.length === 0) {
        return NextResponse.json({
          success: true,
          taskId,
          status: 'PROCESSING',
          message: 'Waiting for sub-task IDs...'
        })
      }

      // Query all sub-tasks
      const results = await Promise.all(
        subTaskIds.map(async (subTaskId) => {
          try {
            const result = await zai.async.result.query(subTaskId)
            return {
              taskId: subTaskId,
              status: result.task_status,
              videoUrl: result.task_status === 'SUCCESS' 
                ? (result.video_result?.[0]?.url ||
                   (result as unknown as { video_url?: string }).video_url ||
                   (result as unknown as { url?: string }).url ||
                   (result as unknown as { video?: string }).video)
                : undefined
            }
          } catch {
            return { taskId: subTaskId, status: 'PROCESSING' }
          }
        })
      )

      // Check if all clips are complete
      const allComplete = results.every(r => r.status === 'SUCCESS')
      const anyFailed = results.some(r => r.status === 'FAIL')
      const allUrls = results.filter(r => r.videoUrl).map(r => r.videoUrl as string)

      if (anyFailed) {
        return NextResponse.json({
          success: false,
          taskId,
          status: 'FAIL',
          error: 'One or more clips failed to generate'
        })
      }

      if (allComplete && allUrls.length > 0) {
        // All clips complete - generate combined audio
        let audioUrl: string | undefined
        
        if (audioSettings.enabled && audioSettings.narrationText?.trim()) {
          try {
            // Generate longer TTS for multi-clip videos
            const fullNarration = audioSettings.narrationText.trim()
            
            // Split long narration into chunks if needed (max 1024 chars per TTS call)
            const chunks: string[] = []
            if (fullNarration.length > 1024) {
              // Split by sentences
              const sentences = fullNarration.match(/[^.!?]+[.!?]+/g) || [fullNarration]
              let currentChunk = ''
              for (const sentence of sentences) {
                if ((currentChunk + sentence).length <= 1024) {
                  currentChunk += sentence
                } else {
                  if (currentChunk) chunks.push(currentChunk)
                  currentChunk = sentence
                }
              }
              if (currentChunk) chunks.push(currentChunk)
            } else {
              chunks.push(fullNarration)
            }

            // Generate TTS for the main narration
            const ttsResponse = await zai.audio.tts.create({
              input: chunks[0].slice(0, 1024),
              voice: audioSettings.voice || 'tongtong',
              speed: Math.max(0.5, Math.min(2.0, audioSettings.speed || 1.0)),
              response_format: 'wav',
              stream: false
            })

            const arrayBuffer = await ttsResponse.arrayBuffer()
            const base64Audio = Buffer.from(new Uint8Array(arrayBuffer)).toString('base64')
            audioUrl = `data:audio/wav;base64,${base64Audio}`
          } catch (ttsError) {
            console.error('TTS generation error:', ttsError)
          }
        }

        return NextResponse.json({
          success: true,
          taskId,
          status: 'SUCCESS',
          videoUrls: allUrls,
          videoUrl: allUrls[0], // Primary URL for backward compatibility
          audioUrl,
          totalClips: results.length,
          message: `Generated ${results.length} clips. Videos available separately.`
        })
      }

      // Still processing - return progress
      const completedCount = results.filter(r => r.status === 'SUCCESS').length
      return NextResponse.json({
        success: true,
        taskId,
        status: 'PROCESSING',
        progress: Math.round((completedCount / results.length) * 100),
        completedClips: completedCount,
        totalClips: results.length
      })
    }

    // Single task query (original behavior)
    const result = await zai.async.result.query(taskId)

    // Extract video URL from multiple possible response fields
    const videoUrl = result.video_result?.[0]?.url ||
                     (result as unknown as { video_url?: string }).video_url ||
                     (result as unknown as { url?: string }).url ||
                     (result as unknown as { video?: string }).video

    // If video is complete and we have narration, generate TTS audio
    let audioUrl: string | undefined
    if (result.task_status === 'SUCCESS' && videoUrl && audioSettings.enabled && audioSettings.narrationText?.trim()) {
      try {
        // Generate TTS audio
        const ttsResponse = await zai.audio.tts.create({
          input: audioSettings.narrationText.trim().slice(0, 1024),
          voice: audioSettings.voice || 'tongtong',
          speed: Math.max(0.5, Math.min(2.0, audioSettings.speed || 1.0)),
          response_format: 'wav',
          stream: false
        })

        // Get audio as base64 for embedding in response
        const arrayBuffer = await ttsResponse.arrayBuffer()
        const base64Audio = Buffer.from(new Uint8Array(arrayBuffer)).toString('base64')
        audioUrl = `data:audio/wav;base64,${base64Audio}`
      } catch (ttsError) {
        console.error('TTS generation error:', ttsError)
        // Continue without audio if TTS fails
      }
    }

    return NextResponse.json({
      success: true,
      taskId,
      status: result.task_status,
      videoUrl: result.task_status === 'SUCCESS' ? videoUrl : undefined,
      audioUrl
    })
  } catch (error) {
    console.error('Status query error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to query task status' },
      { status: 500 }
    )
  }
}
