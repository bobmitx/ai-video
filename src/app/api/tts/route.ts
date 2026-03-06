import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { text, voice, speed, volume } = body

    if (!text || !text.trim()) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      )
    }

    // Validate text length (max 1024 characters per API spec)
    if (text.length > 1024) {
      return NextResponse.json(
        { error: 'Text must be 1024 characters or less' },
        { status: 400 }
      )
    }

    // Validate speed (0.5 to 2.0)
    const speedValue = Math.max(0.5, Math.min(2.0, speed || 1.0))
    
    // Validate volume (> 0, up to 10)
    const volumeValue = Math.max(0.1, Math.min(10, volume || 1.0))

    // Initialize the ZAI SDK
    const zai = await ZAI.create()

    // Generate TTS audio
    // Note: volume parameter is supported per API spec but may not be in TypeScript types
    const response = await zai.audio.tts.create({
      input: text.trim(),
      voice: voice || 'tongtong',
      speed: speedValue,
      response_format: 'wav',
      stream: false,
      ...(volumeValue !== 1.0 && { volume: volumeValue })
    } as Parameters<typeof zai.audio.tts.create>[0])

    // Get array buffer from Response object
    const arrayBuffer = await response.arrayBuffer()
    const buffer = Buffer.from(new Uint8Array(arrayBuffer))

    // Return audio as response
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Content-Length': buffer.length.toString(),
        'Cache-Control': 'no-cache',
      },
    })
  } catch (error) {
    console.error('TTS API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate audio' },
      { status: 500 }
    )
  }
}
