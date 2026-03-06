import { NextRequest, NextResponse } from 'next/server'
import ZAI from 'z-ai-web-dev-sdk'

// Style-based narration themes
const STYLE_THEMES: Record<string, { tone: string; pacing: string; mood: string }> = {
  realistic: { tone: 'documentary', pacing: 'measured', mood: 'informative' },
  pixar: { tone: 'heartwarming', pacing: 'lively', mood: 'uplifting' },
  anime: { tone: 'dramatic', pacing: 'intense', mood: 'emotional' },
  cinematic: { tone: 'epic', pacing: 'grand', mood: 'cinematic' },
  cartoon: { tone: 'playful', pacing: 'bouncy', mood: 'fun' },
  watercolor: { tone: 'poetic', pacing: 'gentle', mood: 'peaceful' },
  '3d': { tone: 'modern', pacing: 'dynamic', mood: 'energetic' },
  noir: { tone: 'mysterious', pacing: 'slow-burn', mood: 'suspenseful' },
  fantasy: { tone: 'magical', pacing: 'enchanting', mood: 'wondrous' },
  scifi: { tone: 'futuristic', pacing: 'technical', mood: 'awe-inspiring' },
  vintage: { tone: 'nostalgic', pacing: 'warm', mood: 'sentimental' },
  stopmotion: { tone: 'whimsical', pacing: 'charming', mood: 'playful' },
}

interface Character {
  name: string
  description: string
  voiceSuggestion: string
}

interface DialogueLine {
  character: string
  line: string
}

// Voice mapping based on character suggestions
const VOICE_MAP: Record<string, string> = {
  'warm female': 'tongtong',
  'lively female': 'chuichui',
  'young female': 'chuichui',
  'calm male': 'xiaochen',
  'professional male': 'xiaochen',
  'british male': 'jam',
  'deep male': 'luodo',
  'expressive male': 'luodo',
  'neutral': 'kazi',
  'clear': 'kazi',
  'natural': 'douji',
}

// Generate AI-powered content using LLM
async function generateAIContent(
  prompt: string, 
  style: string | undefined, 
  theme: { tone: string; mood: string }, 
  targetWordCount: number
): Promise<{ characters: Character[]; dialogue: DialogueLine[]; narration: string }> {
  try {
    const zai = await ZAI.create()
    
    const systemPrompt = `You are an expert screenplay writer and storyteller. Analyze this video prompt and create engaging dialogue or narration.

RULES:
1. Identify characters, setting, and mood from the prompt
2. Generate ${theme.tone} dialogue with ${theme.mood} mood
3. Target ~${targetWordCount} words total
4. Keep dialogue natural and impactful

RESPOND WITH JSON ONLY:
{
  "characters": [{"name": "Name", "description": "Brief description", "voiceSuggestion": "warm female OR calm male OR deep male OR neutral"}],
  "dialogue": [{"character": "Name", "line": "What they say"}],
  "narration": "Scene narration if no dialogue fits"
}

For landscapes/scenery, generate beautiful narration instead of dialogue.`

    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'assistant', content: systemPrompt },
        { role: 'user', content: `Video prompt: "${prompt}"\nStyle: ${style || 'realistic'}\nDuration: ${Math.round(targetWordCount / 2.5)} seconds` }
      ],
      thinking: { type: 'disabled' }
    })

    const responseText = completion.choices?.[0]?.message?.content
    if (!responseText) {
      throw new Error('No response from AI')
    }

    // Parse JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      return {
        characters: parsed.characters || [],
        dialogue: parsed.dialogue || [],
        narration: parsed.narration || ''
      }
    }
    
    throw new Error('Could not parse AI response')
  } catch (error) {
    console.error('AI generation error:', error)
    throw error
  }
}

// Generate fallback content with intelligent pattern matching
function generateFallbackContent(
  prompt: string, 
  style: string | undefined, 
  theme: { tone: string; mood: string }, 
  targetWordCount: number
): { characters: Character[]; dialogue: DialogueLine[]; narration: string } {
  const promptLower = prompt.toLowerCase()
  const characters: Character[] = []
  const dialogue: DialogueLine[] = []
  let narration = ''
  
  // Detect characters from prompt patterns
  const characterPatterns: Array<{pattern: RegExp, name: string, desc: string, voice: string, lines: string[]}> = [
    { 
      pattern: /\b(robot|ai|android|cyborg)\b/i, 
      name: 'Robot', desc: 'A curious artificial intelligence', voice: 'neutral',
      lines: ['What a fascinating world this is.', 'Every moment is a new discovery.']
    },
    { 
      pattern: /\b(knight|warrior|hero|soldier)\b/i, 
      name: 'Knight', desc: 'A brave warrior on a quest', voice: 'deep male',
      lines: ['The path ahead is unclear, but my resolve is unwavering.', 'For honor and glory!']
    },
    { 
      pattern: /\b(detective|investigator|agent)\b/i, 
      name: 'Detective', desc: 'A world-weary investigator', voice: 'deep male',
      lines: ['In this city, every shadow hides a secret.', 'The truth always comes out.']
    },
    { 
      pattern: /\b(child|kid|boy|girl|youth)\b/i, 
      name: 'Child', desc: 'An innocent soul discovering the world', voice: 'young female',
      lines: ['Look at all the beautiful colors!', 'This is amazing!']
    },
    { 
      pattern: /\b(wizard|mage|sorcerer|witch)\b/i, 
      name: 'Wizard', desc: 'A wise magic user', voice: 'deep male',
      lines: ['The ancient magic flows through this land.', 'With great power comes great wonder.']
    },
    { 
      pattern: /\b(princess|prince|queen|king)\b/i, 
      name: 'Royal', desc: 'A noble leader', voice: 'calm male',
      lines: ['My people deserve a better world.', 'Together, we shall prevail.']
    },
    { 
      pattern: /\b(puppy|dog|pup)\b/i, 
      name: 'Puppy', desc: 'A playful young dog', voice: 'young female',
      lines: ['Woof! So many things to chase!', 'This is the best day ever!']
    },
    { 
      pattern: /\b(cat|kitten|kitty)\b/i, 
      name: 'Cat', desc: 'A curious feline', voice: 'warm female',
      lines: ['Everything in this world is worth exploring.', 'Such interesting creatures, humans.']
    },
  ]
  
  // Find matching characters
  for (const charPattern of characterPatterns) {
    if (charPattern.pattern.test(prompt)) {
      characters.push({
        name: charPattern.name,
        description: charPattern.desc,
        voiceSuggestion: charPattern.voice
      })
      // Add dialogue lines
      for (const line of charPattern.lines.slice(0, 2)) {
        dialogue.push({ character: charPattern.name, line })
      }
    }
  }
  
  // If no characters found, generate narration based on scene type
  if (characters.length === 0) {
    const sceneNarrations: Array<{pattern: RegExp, narration: string}> = [
      { pattern: /\b(sunset|sunrise|dawn|dusk)\b/i, narration: 'As the sky paints itself in golden hues, nature puts on its most spectacular show, a moment of pure wonder.' },
      { pattern: /\b(forest|wood|tree)\b/i, narration: 'Deep within the ancient woods, every leaf tells a story of time itself, whispering secrets of ages past.' },
      { pattern: /\b(ocean|sea|wave|beach)\b/i, narration: 'The endless dance of waves speaks of journeys yet to come, each crest a promise of adventure.' },
      { pattern: /\b(city|metropolis|building|street)\b/i, narration: 'In the heart of the metropolis, every light tells a story of dreams and ambitions reaching for the sky.' },
      { pattern: /\b(mountain|peak|cliff|summit)\b/i, narration: 'Above the clouds, where eagles dare, the world unfolds in all its majesty and timeless beauty.' },
      { pattern: /\b(space|star|galaxy|cosmos)\b/i, narration: 'Among the infinite stars, humanity\'s greatest journey begins, reaching beyond the boundaries of imagination.' },
      { pattern: /\b(flower|garden|bloom|meadow)\b/i, narration: 'In nature\'s gentle embrace, beauty blooms in every corner, painting the world with vibrant colors.' },
      { pattern: /\b(rain|storm|thunder|lightning)\b/i, narration: 'The storm rages with raw power, nature\'s symphony of light and sound filling the sky.' },
      { pattern: /\b(snow|winter|ice|frost)\b/i, narration: 'A blanket of white transforms the world into a silent wonderland of crystalline beauty.' },
      { pattern: /\b(river|stream|lake|waterfall)\b/i, narration: 'The waters flow endlessly, carrying stories from distant lands to the sea.' },
    ]
    
    // Find matching narration
    for (const scene of sceneNarrations) {
      if (scene.pattern.test(prompt)) {
        narration = scene.narration
        break
      }
    }
    
    // Style-specific fallback narration
    if (!narration) {
      const styleNarrations: Record<string, string> = {
        cinematic: 'In this moment, time stands still, capturing the essence of pure cinematic beauty and eternal grace.',
        pixar: 'And so begins a tale of wonder, where every heart finds its own adventure and magic awaits.',
        anime: 'With determination burning bright, a new chapter begins to unfold in this epic tale.',
        fantasy: 'In realms where magic breathes and legends come alive, destiny awaits the brave.',
        scifi: 'Across the vast expanse of tomorrow, humanity\'s greatest journey begins with hope.',
        noir: 'In the shadows where secrets dwell, every moment holds a story untold, waiting to be discovered.',
        cartoon: 'With a bounce and a hop, adventure is just around the corner in this colorful world!',
        watercolor: 'Like paint upon a canvas, life flows with gentle grace and endless possibility.',
        vintage: 'In days gone by, memories were made to last forever, captured in timeless beauty.',
        stopmotion: 'Every frame a tiny masterpiece, crafted with love and wonder, telling stories one moment at a time.',
        realistic: 'A moment frozen in time, waiting to tell its story to those who watch with open hearts.',
        '3d': 'In dimensions unexplored, imagination takes physical form, bringing dreams to life.',
      }
      narration = styleNarrations[style?.toLowerCase() || ''] || styleNarrations.realistic
    }
  }
  
  return { characters, dialogue, narration }
}

// Map voice suggestion to actual voice
function mapVoice(voiceSuggestion: string): string {
  const voiceKey = Object.keys(VOICE_MAP).find(key => 
    voiceSuggestion?.toLowerCase().includes(key)
  ) || 'neutral'
  return VOICE_MAP[voiceKey] || 'kazi'
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { prompt, style, duration } = body as {
      prompt: string
      style?: string
      duration?: number
    }

    if (!prompt || prompt.trim().length < 5) {
      return NextResponse.json(
        { error: 'Please provide a more detailed prompt (at least 5 characters)' },
        { status: 400 }
      )
    }
    
    const theme = STYLE_THEMES[style || 'realistic'] || STYLE_THEMES.realistic
    const durationSeconds = duration || 10
    const targetWordCount = Math.floor(durationSeconds * 2.5)
    
    let content: { characters: Character[]; dialogue: DialogueLine[]; narration: string }
    let usedFallback = false
    
    try {
      // Try AI generation first
      content = await generateAIContent(prompt, style, theme, targetWordCount)
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : ''
      console.log('AI generation failed, using fallback:', errorMessage)
      
      // Check if it's an auth error
      if (errorMessage.includes('401') || errorMessage.includes('X-Token') || errorMessage.includes('missing')) {
        usedFallback = true
        content = generateFallbackContent(prompt, style, theme, targetWordCount)
      } else {
        // For other errors, still use fallback
        usedFallback = true
        content = generateFallbackContent(prompt, style, theme, targetWordCount)
      }
    }
    
    // Map voices for characters
    const charactersWithVoices = content.characters.map(char => ({
      ...char,
      voice: mapVoice(char.voiceSuggestion)
    }))
    
    // Clean dialogue
    const cleanDialogue = content.dialogue
      .filter(d => d.character && d.line && d.line.trim().length > 0)
      .slice(0, 5)

    return NextResponse.json({
      success: true,
      characters: charactersWithVoices,
      dialogue: cleanDialogue,
      narration: content.narration.slice(0, 1024),
      sceneDescription: prompt,
      targetWordCount,
      style: style || 'realistic',
      theme,
      fallback: usedFallback,
      note: usedFallback ? 'Generated using intelligent pattern matching (LLM API requires authentication)' : undefined
    })

  } catch (error) {
    console.error('Dialogue generation error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate dialogue' },
      { status: 500 }
    )
  }
}
