import { NextRequest, NextResponse } from 'next/server'

// Hugging Face Video Generation API
// Uses free-tier models like ModelScope text-to-video
// Token can be provided via environment variable or request body

const HF_API_URL = "https://api-inference.huggingface.co/models"

// Available free video models on Hugging Face
const VIDEO_MODELS: Record<string, string> = {
  'modelscope': 'ali-vilab/text-to-video-ms-1.7b',
  'zeroscope': 'cerspense/zeroscope_v2_576w',
  'zeroscope-xl': 'cerspense/zeroscope_v2_XL',
}

// Style modifiers for prompts
const STYLE_MODIFIERS: Record<string, string> = {
  realistic: ', photorealistic, ultra detailed, natural lighting, 8k resolution',
  pixar: ', Pixar animation style, 3D rendered, vibrant colors, expressive characters',
  anime: ', anime style, manga aesthetic, cel shaded, vibrant colors',
  cinematic: ', cinematic, dramatic lighting, film grain, movie quality',
  cartoon: ', 2D cartoon style, hand-drawn animation, vibrant colors',
  watercolor: ', watercolor painting style, artistic, soft edges',
  '3d': ', 3D animation, modern CGI, high quality render',
  noir: ', film noir style, black and white, dramatic shadows',
  fantasy: ', fantasy art style, magical, ethereal glow, epic atmosphere',
  scifi: ', sci-fi style, futuristic, neon lights, cyber aesthetic',
  vintage: ', vintage style, retro aesthetic, warm tones, film look',
  stopmotion: ', stop motion animation style, claymation look',
}

interface VideoResult {
  success: boolean
  videoUrl?: string
  error?: string
  model: string
  modelLoading?: boolean
  estimatedTime?: number
}

// Call Hugging Face API
async function generateVideoHF(
  prompt: string, 
  model: string,
  token: string
): Promise<VideoResult> {
  const modelId = VIDEO_MODELS[model] || VIDEO_MODELS.modelscope
  
  try {
    const response = await fetch(`${HF_API_URL}/${modelId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          num_frames: 24,  // More frames for smoother video
          fps: 8,
        }
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      let errorData: { error?: string; estimated_time?: number } = {}
      
      try {
        errorData = JSON.parse(errorText)
      } catch {
        // Not JSON, use text
      }
      
      // Handle model loading (HF sometimes needs to load models)
      if (response.status === 503) {
        return {
          success: false,
          error: `Model "${modelId}" is loading. This takes 2-3 minutes for first request. Please try again in ${Math.ceil(errorData.estimated_time || 120)} seconds.`,
          model: modelId,
          modelLoading: true,
          estimatedTime: errorData.estimated_time || 120
        }
      }
      
      // Handle auth errors
      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: 'Invalid Hugging Face token. Make sure you have a valid token from https://huggingface.co/settings/tokens',
          model: modelId
        }
      }
      
      return {
        success: false,
        error: errorData.error || `API error: ${response.status} - ${errorText.slice(0, 100)}`,
        model: modelId
      }
    }

    // The response is a video blob
    const videoBlob = await response.blob()
    
    // Check if we got actual video content
    if (videoBlob.size < 1000) {
      return {
        success: false,
        error: 'Received empty or invalid video data. Try a different prompt or model.',
        model: modelId
      }
    }
    
    // Convert to base64 for easier handling
    const arrayBuffer = await videoBlob.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    const videoDataUrl = `data:video/mp4;base64,${base64}`

    return {
      success: true,
      videoUrl: videoDataUrl,
      model: modelId
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      model: modelId
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { prompt, style, model: requestedModel, hfToken: requestToken } = body as {
      prompt: string
      style?: string
      model?: string
      hfToken?: string
    }

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      )
    }

    // Enhance prompt with style
    let enhancedPrompt = prompt
    if (style && STYLE_MODIFIERS[style]) {
      enhancedPrompt = prompt + STYLE_MODIFIERS[style]
    }

    // Get Hugging Face token - prefer request body, fallback to env
    const hfToken = requestToken || process.env.HUGGINGFACE_API_TOKEN
    
    if (!hfToken || hfToken === 'your_hf_token_here') {
      return NextResponse.json({
        success: false,
        error: 'Hugging Face token required',
        message: 'Enter your free Hugging Face token below (get one from huggingface.co/settings/tokens)',
        enhancedPrompt,
        needsToken: true
      }, { status: 200 })
    }

    // Select model
    const model = requestedModel || 'modelscope'

    // Generate video
    const result = await generateVideoHF(enhancedPrompt, model, hfToken)

    if (!result.success) {
      return NextResponse.json({
        success: false,
        error: result.error,
        model: result.model,
        enhancedPrompt,
        modelLoading: result.modelLoading,
        estimatedTime: result.estimatedTime
      }, { status: 200 })
    }

    return NextResponse.json({
      success: true,
      videoUrl: result.videoUrl,
      model: result.model,
      enhancedPrompt,
      style: style || 'realistic'
    })

  } catch (error) {
    console.error('Video generation error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate video' },
      { status: 500 }
    )
  }
}

// GET endpoint to check available models
export async function GET() {
  return NextResponse.json({
    models: Object.keys(VIDEO_MODELS).map(key => ({
      id: key,
      modelId: VIDEO_MODELS[key],
      name: key.charAt(0).toUpperCase() + key.slice(1).replace('-', ' ')
    })),
    hasEnvToken: !!process.env.HUGGINGFACE_API_TOKEN && 
                 process.env.HUGGINGFACE_API_TOKEN !== 'your_hf_token_here'
  })
}
