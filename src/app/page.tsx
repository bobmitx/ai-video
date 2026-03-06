'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Video, 
  Wand2, 
  Download, 
  Loader2, 
  Sparkles, 
  Clock, 
  Film, 
  MonitorPlay,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Palette,
  Volume2,
  VolumeX,
  Mic,
  Play,
  Square,
  Plus,
  Minus,
  Music,
  Users,
  FileText,
  Info,
  Key,
  ExternalLink,
  Eye,
  EyeOff,
  Check
} from 'lucide-react'
import { toast } from 'sonner'

interface AudioSettings {
  enabled: boolean
  autoGenerate: boolean
  narrationText: string
  voice: string
  speed: number
  volume: number
}

interface DialogueLine {
  id: string
  character: string
  text: string
  voice: string
}

interface Character {
  name: string
  description: string
  voice?: string
}

interface VideoSettings {
  quality: 'speed' | 'quality'
  duration: number
  fps: number
  size: string
  style: string
  audio: AudioSettings
  dialogues: DialogueLine[]
  useDialogues: boolean
}

interface VideoTask {
  id: string
  taskId: string
  masterTaskId?: string
  subTaskIds?: string[]
  prompt: string
  settings: VideoSettings
  status: 'pending' | 'processing' | 'success' | 'failed'
  progress: number
  videoUrl?: string
  videoUrls?: string[]
  audioUrl?: string
  totalClips?: number
  completedClips?: number
  createdAt: Date
  error?: string
}

const VIDEO_SIZES = [
  { value: '1024x1024', label: '1024x1024 (Square)' },
  { value: '1920x1080', label: '1920x1080 (Full HD)' },
  { value: '1280x720', label: '1280x720 (HD)' },
  { value: '768x1344', label: '768x1344 (Vertical)' },
  { value: '1344x768', label: '1344x768 (Wide)' },
  { value: '1440x720', label: '1440x720 (Cinematic)' },
  { value: '720x1440', label: '720x1440 (Portrait)' },
]

const VISUAL_STYLES = [
  { 
    value: 'realistic', 
    label: 'Realistic', 
    description: 'Photorealistic visuals',
    themeMood: 'natural'
  },
  { 
    value: 'pixar', 
    label: 'Pixar Style', 
    description: 'Disney/Pixar 3D animation',
    themeMood: 'uplifting'
  },
  { 
    value: 'anime', 
    label: 'Anime/Manga', 
    description: 'Japanese anime aesthetic',
    themeMood: 'dramatic'
  },
  { 
    value: 'cinematic', 
    label: 'Cinematic', 
    description: 'Hollywood film look',
    themeMood: 'epic'
  },
  { 
    value: 'cartoon', 
    label: 'Cartoon', 
    description: '2D cartoon animation',
    themeMood: 'playful'
  },
  { 
    value: 'watercolor', 
    label: 'Watercolor', 
    description: 'Painted watercolor art',
    themeMood: 'peaceful'
  },
  { 
    value: '3d', 
    label: '3D Animation', 
    description: 'Modern 3D graphics',
    themeMood: 'modern'
  },
  { 
    value: 'noir', 
    label: 'Film Noir', 
    description: 'Classic black & white',
    themeMood: 'mysterious'
  },
  { 
    value: 'fantasy', 
    label: 'Fantasy Art', 
    description: 'Epic fantasy illustration',
    themeMood: 'magical'
  },
  { 
    value: 'scifi', 
    label: 'Sci-Fi', 
    description: 'Futuristic sci-fi look',
    themeMood: 'futuristic'
  },
  { 
    value: 'vintage', 
    label: 'Vintage', 
    description: 'Retro vintage look',
    themeMood: 'nostalgic'
  },
  { 
    value: 'stopmotion', 
    label: 'Stop Motion', 
    description: 'Claymation style',
    themeMood: 'whimsical'
  },
]

const TTS_VOICES = [
  { value: 'tongtong', label: 'Tong Tong', description: 'Warm & Friendly', gender: 'female' },
  { value: 'chuichui', label: 'Chui Chui', description: 'Lively & Cute', gender: 'female' },
  { value: 'xiaochen', label: 'Xiao Chen', description: 'Calm & Professional', gender: 'male' },
  { value: 'jam', label: 'Jam', description: 'British Gentleman', gender: 'male' },
  { value: 'kazi', label: 'Kazi', description: 'Clear & Standard', gender: 'neutral' },
  { value: 'douji', label: 'Dou Ji', description: 'Natural & Smooth', gender: 'neutral' },
  { value: 'luodo', label: 'Luo Do', description: 'Expressive', gender: 'male' },
]

const AUDIO_THEME_PRESETS: Record<string, { description: string; voice: string; speed: number }> = {
  natural: { description: 'Natural documentary narration', voice: 'xiaochen', speed: 0.9 },
  uplifting: { description: 'Cheerful and energetic', voice: 'chuichui', speed: 1.1 },
  dramatic: { description: 'Intense and emotional', voice: 'luodo', speed: 0.85 },
  epic: { description: 'Grand and cinematic', voice: 'jam', speed: 0.9 },
  playful: { description: 'Fun and bouncy', voice: 'chuichui', speed: 1.2 },
  peaceful: { description: 'Calm and soothing', voice: 'tongtong', speed: 0.85 },
  modern: { description: 'Contemporary and crisp', voice: 'kazi', speed: 1.0 },
  mysterious: { description: 'Dark and intriguing', voice: 'jam', speed: 0.8 },
  magical: { description: 'Enchanting and ethereal', voice: 'tongtong', speed: 0.9 },
  futuristic: { description: 'Technical and precise', voice: 'kazi', speed: 1.0 },
  nostalgic: { description: 'Warm and reflective', voice: 'xiaochen', speed: 0.85 },
  whimsical: { description: 'Quirky and imaginative', voice: 'douji', speed: 1.1 },
}

const EXAMPLE_PROMPTS = [
  { prompt: "A majestic eagle soaring through golden sunset clouds", style: "cinematic", narration: "High above the mountains, an eagle rides the warm currents of the setting sun." },
  { prompt: "A curious robot exploring a colorful garden full of flowers", style: "pixar", narration: "In a world where robots dream, one small unit discovered the beauty of nature." },
  { prompt: "A brave knight facing a dragon in an enchanted forest", style: "fantasy", narration: "The knight stood firm as the dragon emerged from the ancient trees." },
  { prompt: "Two samurais dueling under cherry blossoms at dawn", style: "anime", narration: "Under the falling petals, two warriors prepared for their final duel." },
  { prompt: "A futuristic city with flying cars and neon lights", style: "scifi", narration: "In the year 2150, the city never sleeps under artificial skies." },
  { prompt: "A cozy cabin in the snowy mountains with smoke rising", style: "watercolor", narration: "Deep in the winter wilderness, a warm fire awaits the weary traveler." },
  { prompt: "A detective walking through rain-soaked streets at night", style: "noir", narration: "The rain couldn't wash away the sins of this city." },
  { prompt: "A playful puppy chasing butterflies in a meadow", style: "cartoon", narration: "Little did the puppy know, the butterflies were playing a game too!" },
]

const formatDuration = (seconds: number): string => {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (secs === 0) return `${mins}m`
  return `${mins}m ${secs}s`
}

const generateId = () => Math.random().toString(36).substring(2, 9)

// Synced Video Player Component
function SyncedVideoPlayer({ videoUrl, audioUrl }: { videoUrl: string; audioUrl?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)

  const handlePlay = useCallback(() => {
    if (audioRef.current && videoRef.current) {
      audioRef.current.currentTime = videoRef.current.currentTime
      audioRef.current.play().catch(() => {})
    }
  }, [])

  const handlePause = useCallback(() => {
    if (audioRef.current) audioRef.current.pause()
  }, [])

  const handleSeeked = useCallback(() => {
    if (audioRef.current && videoRef.current) {
      audioRef.current.currentTime = videoRef.current.currentTime
    }
  }, [])

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current && videoRef.current) {
      const diff = Math.abs(audioRef.current.currentTime - videoRef.current.currentTime)
      if (diff > 0.3) audioRef.current.currentTime = videoRef.current.currentTime
    }
  }, [])

  return (
    <div className="aspect-video bg-black relative group">
      <video
        ref={videoRef}
        src={videoUrl}
        controls
        className="w-full h-full object-contain"
        preload="metadata"
        onPlay={handlePlay}
        onPause={handlePause}
        onSeeked={handleSeeked}
        onTimeUpdate={handleTimeUpdate}
      />
      {audioUrl && <audio ref={audioRef} src={audioUrl} preload="metadata" />}
      {audioUrl && (
        <div className="absolute top-2 right-2 bg-emerald-500/80 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
          <Music className="w-3 h-3" />
          Narration
        </div>
      )}
    </div>
  )
}

// Multi-clip video display component
function MultiClipVideoDisplay({ videoUrls, audioUrl }: { videoUrls: string[]; audioUrl?: string }) {
  const [activeIndex, setActiveIndex] = useState(0)

  return (
    <div className="space-y-2">
      <SyncedVideoPlayer videoUrl={videoUrls[activeIndex]} audioUrl={audioUrl} />
      {videoUrls.length > 1 && (
        <div className="flex gap-2 p-2 bg-slate-900/50 rounded-lg overflow-x-auto">
          {videoUrls.map((url, index) => (
            <Button
              key={index}
              variant={activeIndex === index ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveIndex(index)}
              className={`shrink-0 ${activeIndex === index ? 'bg-purple-500' : 'bg-slate-700/50 border-slate-600'}`}
            >
              Clip {index + 1}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Home() {
  const [prompt, setPrompt] = useState('')
  const [settings, setSettings] = useState<VideoSettings>({
    quality: 'quality',
    duration: 10,
    fps: 30,
    size: '1920x1080',
    style: 'realistic',
    audio: {
      enabled: true,
      autoGenerate: true,
      narrationText: '',
      voice: 'tongtong',
      speed: 1.0,
      volume: 1.0
    },
    dialogues: [{ id: generateId(), character: 'Narrator', text: '', voice: 'tongtong' }],
    useDialogues: false
  })
  const [isGenerating, setIsGenerating] = useState(false)
  const [videoHistory, setVideoHistory] = useState<VideoTask[]>([])
  const [currentTask, setCurrentTask] = useState<VideoTask | null>(null)
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null)
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false)
  const [isGeneratingDialogues, setIsGeneratingDialogues] = useState(false)
  const [generatedCharacters, setGeneratedCharacters] = useState<Character[]>([])
  const audioRef = useRef<HTMLAudioElement>(null)
  
  // Hugging Face Token State
  const [hfToken, setHfToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null)
  const [isValidatingToken, setIsValidatingToken] = useState(false)

  // Load video history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('videoHistory')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        // Ensure each video has a unique id
        const migratedHistory = parsed.map((v: VideoTask, index: number) => ({
          ...v,
          id: v.id || `migrated-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 7)}`,
          createdAt: new Date(v.createdAt)
        }))
        setVideoHistory(migratedHistory)
      } catch (e) { console.error('Failed to load video history:', e) }
    }
    
    // Load HF token from localStorage
    const savedToken = localStorage.getItem('hfToken')
    if (savedToken) {
      setHfToken(savedToken)
      setIsTokenValid(true)
    }
  }, [])

  // Save video history to localStorage
  useEffect(() => {
    localStorage.setItem('videoHistory', JSON.stringify(videoHistory))
  }, [videoHistory])
  
  // Save HF token to localStorage
  useEffect(() => {
    if (hfToken.trim()) {
      localStorage.setItem('hfToken', hfToken)
    } else {
      localStorage.removeItem('hfToken')
    }
  }, [hfToken])

  // Update audio settings when style changes
  useEffect(() => {
    if (settings.audio.autoGenerate && settings.audio.enabled) {
      const themePreset = AUDIO_THEME_PRESETS[settings.style]
      if (themePreset) {
        setSettings(s => ({ ...s, audio: { ...s.audio, voice: themePreset.voice, speed: themePreset.speed } }))
      }
    }
  }, [settings.style])

  // Poll for task status
  const pollTaskStatus = useCallback(async (task: VideoTask) => {
    try {
      const params = new URLSearchParams()
      if (task.settings.audio.enabled) {
        params.set('audioEnabled', 'true')
        const narrationText = task.settings.useDialogues
          ? task.settings.dialogues.map(d => d.text).filter(t => t.trim()).join(' ')
          : task.settings.audio.narrationText
        if (narrationText?.trim()) {
          params.set('narrationText', narrationText.trim())
          params.set('voice', task.settings.audio.voice || 'tongtong')
          params.set('speed', (task.settings.audio.speed || 1.0).toString())
          params.set('volume', (task.settings.audio.volume || 1.0).toString())
        }
      }
      
      // Handle multi-clip tasks
      if (task.masterTaskId && task.subTaskIds && task.subTaskIds.length > 0) {
        params.set('subTaskIds', task.subTaskIds.join(','))
      }

      const url = `/api/video/status/${task.taskId}${params.toString() ? `?${params.toString()}` : ''}`
      const response = await fetch(url)
      const data = await response.json()

      if (!response.ok) throw new Error(data.error || 'Failed to check status')

      const updatedTask: VideoTask = {
        ...task,
        status: data.status.toLowerCase() as VideoTask['status'],
        progress: data.progress || (data.status === 'SUCCESS' ? 100 : Math.min(task.progress + 5, 95)),
        videoUrl: data.videoUrl,
        videoUrls: data.videoUrls,
        audioUrl: data.audioUrl,
        totalClips: data.totalClips,
        completedClips: data.completedClips
      }

      if (data.status === 'SUCCESS') {
        updatedTask.progress = 100
        setVideoHistory(prev => [updatedTask, ...prev.filter(v => v.taskId !== task.taskId)])
        setCurrentTask(null)
        const clipMsg = data.videoUrls?.length > 1 ? ` (${data.videoUrls.length} clips)` : ''
        toast.success(`Video generated successfully!${clipMsg}`)
        return null
      } else if (data.status === 'FAIL') {
        updatedTask.status = 'failed'
        updatedTask.error = data.error || 'Video generation failed'
        setVideoHistory(prev => [updatedTask, ...prev.filter(v => v.taskId !== task.taskId)])
        setCurrentTask(null)
        toast.error('Video generation failed')
        return null
      }

      return updatedTask
    } catch (error) {
      console.error('Polling error:', error)
      return task
    }
  }, [])

  // Polling effect
  useEffect(() => {
    if (!currentTask || currentTask.status === 'success' || currentTask.status === 'failed') return
    const interval = setInterval(async () => {
      const updated = await pollTaskStatus(currentTask)
      if (updated) setCurrentTask(updated)
    }, 5000)
    return () => clearInterval(interval)
  }, [currentTask, pollTaskStatus])

  // Generate audio preview
  const generateAudioPreview = async () => {
    const textToConvert = settings.useDialogues
      ? settings.dialogues.map(d => d.text).filter(t => t.trim()).join(' ')
      : settings.audio.narrationText
    
    if (!textToConvert.trim()) {
      toast.error('Please enter some text to convert to audio')
      return
    }

    setIsGeneratingAudio(true)
    setAudioPreviewUrl(null)

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToConvert.slice(0, 500),
          voice: settings.audio.voice,
          speed: settings.audio.speed,
          volume: settings.audio.volume
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to generate audio')
      }

      const audioBlob = await response.blob()
      const url = URL.createObjectURL(audioBlob)
      setAudioPreviewUrl(url)
      toast.success('Audio preview ready!')
    } catch (error) {
      console.error('Audio preview error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to generate audio preview')
    } finally {
      setIsGeneratingAudio(false)
    }
  }

  // Validate HF Token
  const validateToken = async () => {
    if (!hfToken.trim()) {
      toast.error('Please enter a Hugging Face token')
      return
    }
    
    setIsValidatingToken(true)
    try {
      // Test token by calling HF API info endpoint
      const response = await fetch('https://huggingface.co/api/whoami-v2', {
        headers: {
          'Authorization': `Bearer ${hfToken.trim()}`
        }
      })
      
      if (response.ok) {
        setIsTokenValid(true)
        toast.success('Hugging Face token validated!')
      } else {
        setIsTokenValid(false)
        toast.error('Invalid token. Get a free token from huggingface.co/settings/tokens')
      }
    } catch {
      setIsTokenValid(false)
      toast.error('Failed to validate token. Check your connection.')
    } finally {
      setIsValidatingToken(false)
    }
  }

  // Generate video
  const generateVideo = async () => {
    if (!prompt.trim()) {
      toast.error('Please enter a prompt')
      return
    }
    
    if (!hfToken.trim()) {
      toast.error('Please enter your Hugging Face token first', {
        description: 'Get a free token from huggingface.co/settings/tokens'
      })
      return
    }

    setIsGenerating(true)
    const tempId = `video-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`

    const newTask: VideoTask = {
      id: tempId,
      taskId: tempId,
      prompt: prompt.trim(),
      settings: JSON.parse(JSON.stringify(settings)),
      status: 'processing',
      progress: 10,
      createdAt: new Date()
    }
    setCurrentTask(newTask)

    try {
      const response = await fetch('/api/video/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          style: settings.style,
          model: 'modelscope',
          hfToken: hfToken.trim()
        })
      })

      const data = await response.json()

      // Check for errors
      if (!data.success) {
        if (data.needsToken) {
          toast.error('Hugging Face token required')
          setIsTokenValid(false)
        } else if (data.modelLoading) {
          toast.info('Model is loading...', {
            duration: 6000,
            description: data.error
          })
        } else {
          throw new Error(data.error || 'Failed to create video')
        }
        
        // Update task with error
        const failedTask: VideoTask = {
          ...newTask,
          status: 'failed',
          error: data.error || 'Generation failed'
        }
        setVideoHistory(prev => [failedTask, ...prev])
        setCurrentTask(null)
        setIsGenerating(false)
        return
      }

      // Success - video was generated
      if (data.videoUrl) {
        const completedTask: VideoTask = {
          ...newTask,
          status: 'success',
          progress: 100,
          videoUrl: data.videoUrl,
          error: undefined
        }
        
        setVideoHistory(prev => [completedTask, ...prev])
        setCurrentTask(null)
        toast.success('Video generated successfully!')
        setIsTokenValid(true)
      }

    } catch (error) {
      console.error('Generation error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to generate video')
      
      // Add failed task to history
      const failedTask: VideoTask = {
        ...newTask,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Generation failed'
      }
      setVideoHistory(prev => [failedTask, ...prev])
      setCurrentTask(null)
    } finally {
      setIsGenerating(false)
    }
  }

  // Auto-generate dialogues from prompt using AI
  const generateDialoguesFromPrompt = useCallback(async () => {
    if (!prompt.trim()) {
      toast.error('Please enter a prompt first')
      return
    }

    setIsGeneratingDialogues(true)
    try {
      const response = await fetch('/api/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          style: settings.style,
          duration: settings.duration
        })
      })

      const data = await response.json()

      if (!response.ok) throw new Error(data.error || 'Failed to generate dialogues')

      // Store characters
      if (data.characters && data.characters.length > 0) {
        setGeneratedCharacters(data.characters)
      }

      // Update settings with generated dialogues
      if (data.dialogue && data.dialogue.length > 0) {
        const generatedDialogues: DialogueLine[] = data.dialogue.map((d: { character: string; line: string }, index: number) => ({
          id: generateId(),
          character: d.character,
          text: d.line,
          voice: data.characters?.[index]?.voice || TTS_VOICES[index % TTS_VOICES.length].value
        }))

        setSettings(s => ({
          ...s,
          dialogues: generatedDialogues,
          useDialogues: true,
          audio: { ...s.audio, enabled: true, narrationText: data.narration || '' }
        }))

        toast.success(`Generated ${generatedDialogues.length} lines with ${data.characters?.length || 0} characters!`)
      } else if (data.narration) {
        setSettings(s => ({
          ...s,
          useDialogues: false,
          audio: { ...s.audio, enabled: true, narrationText: data.narration }
        }))
        toast.success('Generated narration for your video!')
      }
    } catch (error) {
      console.error('Dialogue generation error:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to generate dialogues')
    } finally {
      setIsGeneratingDialogues(false)
    }
  }, [prompt, settings.style, settings.duration])

  // Auto-generate when prompt changes (debounced)
  useEffect(() => {
    if (!settings.audio.autoGenerate || !prompt.trim() || prompt.length < 20) return
    const timer = setTimeout(() => generateDialoguesFromPrompt(), 2000)
    return () => clearTimeout(timer)
  }, [prompt, settings.audio.autoGenerate, generateDialoguesFromPrompt])

  const clearHistory = () => {
    setVideoHistory([])
    localStorage.removeItem('videoHistory')
    toast.success('History cleared')
  }

  const handleExampleClick = (example: typeof EXAMPLE_PROMPTS[0]) => {
    setPrompt(example.prompt)
    setSettings(s => ({ ...s, style: example.style, audio: { ...s.audio, narrationText: example.narration } }))
  }

  const addDialogue = () => {
    setSettings(s => ({
      ...s,
      dialogues: [...s.dialogues, { id: generateId(), character: `Character ${s.dialogues.length + 1}`, text: '', voice: 'tongtong' }]
    }))
  }

  const removeDialogue = (id: string) => {
    if (settings.dialogues.length > 1) {
      setSettings(s => ({ ...s, dialogues: s.dialogues.filter(d => d.id !== id) }))
    }
  }

  const updateDialogue = (id: string, field: keyof DialogueLine, value: string) => {
    setSettings(s => ({
      ...s,
      dialogues: s.dialogues.map(d => d.id === id ? { ...d, [field]: value } : d)
    }))
  }

  const getStatusBadge = (status: VideoTask['status']) => {
    switch (status) {
      case 'pending': return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
      case 'processing': return <Badge variant="default" className="bg-amber-500"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Processing</Badge>
      case 'success': return <Badge variant="default" className="bg-emerald-500"><CheckCircle2 className="w-3 h-3 mr-1" />Complete</Badge>
      case 'failed': return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>
    }
  }

  const selectedStyle = VISUAL_STYLES.find(s => s.value === settings.style)
  const selectedVoice = TTS_VOICES.find(v => v.value === settings.audio.voice)
  const themePreset = AUDIO_THEME_PRESETS[settings.style]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="min-h-screen flex flex-col">
        {/* Header */}
        <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl">
                  <Video className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                    AI Video Studio
                  </h1>
                  <p className="text-sm text-slate-400">Transform your ideas into videos with AI-powered narration</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <span className="text-sm text-slate-400">Powered by AI</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 container mx-auto px-4 py-8">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Left Panel - Input */}
            <div className="space-y-6">
              {/* Prompt Input */}
              <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Wand2 className="w-5 h-5 text-purple-400" />
                    Describe Your Video
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Enter a detailed description - AI will auto-generate characters and dialogue
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder="A curious robot exploring a colorful garden full of flowers, discovering butterflies for the first time..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="min-h-32 bg-slate-900/50 border-slate-600 text-white placeholder:text-slate-500 focus:border-purple-500"
                    disabled={isGenerating || !!currentTask}
                  />
                  
                  <div className="space-y-2">
                    <Label className="text-slate-400 text-sm">Quick Start Examples:</Label>
                    <ScrollArea className="h-24">
                      <div className="flex flex-wrap gap-2">
                        {EXAMPLE_PROMPTS.map((example, i) => (
                          <Button
                            key={i}
                            variant="outline"
                            size="sm"
                            className="text-xs bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                            onClick={() => handleExampleClick(example)}
                            disabled={isGenerating || !!currentTask}
                          >
                            {example.prompt.slice(0, 30)}...
                          </Button>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </CardContent>
              </Card>

              {/* Hugging Face Token Input */}
              <Card className={`bg-slate-800/50 backdrop-blur-sm ${isTokenValid ? 'border-emerald-500/30' : 'border-amber-500/30'}`}>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Key className={`w-5 h-5 ${isTokenValid ? 'text-emerald-400' : 'text-amber-400'}`} />
                    Hugging Face API Token
                    {isTokenValid && (
                      <Badge variant="outline" className="border-emerald-500/50 text-emerald-400 text-xs">
                        <Check className="w-3 h-3 mr-1" />Connected
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    Free video generation powered by Hugging Face models
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showToken ? 'text' : 'password'}
                        placeholder="hf_xxxxxxxxxxxxxxxxxxxxxx"
                        value={hfToken}
                        onChange={(e) => {
                          setHfToken(e.target.value)
                          setIsTokenValid(null)
                        }}
                        className="bg-slate-900/50 border-slate-600 text-white placeholder:text-slate-500 focus:border-purple-500 pr-10"
                        disabled={isGenerating || !!currentTask}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 text-slate-400 hover:text-white"
                        onClick={() => setShowToken(!showToken)}
                      >
                        {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                    </div>
                    <Button
                      variant="outline"
                      onClick={validateToken}
                      disabled={isValidatingToken || !hfToken.trim() || isGenerating || !!currentTask}
                      className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
                    >
                      {isValidatingToken ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify'}
                    </Button>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm">
                    <a 
                      href="https://huggingface.co/settings/tokens" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-purple-400 hover:text-purple-300 flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Get your free token
                    </a>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-500">Free tier available</span>
                  </div>
                  
                  <div className="p-3 bg-slate-700/30 rounded-lg border border-slate-600/50">
                    <p className="text-xs text-slate-400">
                      <span className="text-emerald-400 font-medium">Free Models:</span> ModelScope, Zeroscope v2 • 
                      <span className="text-slate-500 ml-1">Videos are ~2-4 seconds, model loads on first request</span>
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Audio Settings */}
              <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    {settings.audio.enabled ? <Volume2 className="w-5 h-5 text-emerald-400" /> : <VolumeX className="w-5 h-5 text-slate-500" />}
                    Audio & Narration
                  </CardTitle>
                  <CardDescription className="text-slate-400">
                    AI auto-generates narration based on your prompt
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-slate-300">Enable Audio</Label>
                      <p className="text-xs text-slate-500">Generate AI narration</p>
                    </div>
                    <Switch
                      checked={settings.audio.enabled}
                      onCheckedChange={(checked) => setSettings(s => ({ ...s, audio: { ...s.audio, enabled: checked } }))}
                      disabled={isGenerating || !!currentTask}
                    />
                  </div>

                  {settings.audio.enabled && (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label className="text-slate-300">Auto-Generate Content</Label>
                          <p className="text-xs text-slate-500">AI creates dialogue from your prompt</p>
                        </div>
                        <Switch
                          checked={settings.audio.autoGenerate}
                          onCheckedChange={(checked) => setSettings(s => ({ ...s, audio: { ...s.audio, autoGenerate: checked } }))}
                          disabled={isGenerating || !!currentTask}
                        />
                      </div>

                      {themePreset && (
                        <div className="p-3 bg-slate-700/30 rounded-lg border border-slate-600/50">
                          <p className="text-xs text-slate-400">
                            <span className="text-purple-400 font-medium">Auto Theme:</span> {themePreset.description}
                          </p>
                        </div>
                      )}

                      {/* AI Generated Characters Display */}
                      {generatedCharacters.length > 0 && (
                        <div className="p-3 bg-purple-500/10 rounded-lg border border-purple-500/30">
                          <div className="flex items-center gap-2 mb-2">
                            <Users className="w-4 h-4 text-purple-400" />
                            <span className="text-sm font-medium text-purple-300">AI Generated Characters</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {generatedCharacters.map((char, i) => (
                              <Badge key={i} variant="outline" className="border-purple-500/50 text-purple-300">
                                {char.name} - {char.description}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      <Tabs value={settings.useDialogues ? 'dialogues' : 'narration'} onValueChange={(v) => setSettings(s => ({ ...s, useDialogues: v === 'dialogues' }))}>
                        <TabsList className="bg-slate-900/50 border border-slate-600 w-full">
                          <TabsTrigger value="narration" className="flex-1 data-[state=active]:bg-slate-700">
                            <FileText className="w-4 h-4 mr-1" />
                            Narration
                          </TabsTrigger>
                          <TabsTrigger value="dialogues" className="flex-1 data-[state=active]:bg-slate-700">
                            <Users className="w-4 h-4 mr-1" />
                            Dialogues
                          </TabsTrigger>
                        </TabsList>

                        <TabsContent value="narration" className="space-y-4 mt-4">
                          <div className="space-y-2">
                            <Textarea
                              placeholder="AI will generate narration automatically, or enter your own..."
                              value={settings.audio.narrationText}
                              onChange={(e) => setSettings(s => ({ ...s, audio: { ...s.audio, narrationText: e.target.value } }))}
                              className="min-h-24 bg-slate-900/50 border-slate-600 text-white placeholder:text-slate-500 focus:border-purple-500"
                              disabled={isGenerating || !!currentTask}
                            />
                            <p className="text-xs text-slate-500">{settings.audio.narrationText.length}/1024 characters</p>
                          </div>
                        </TabsContent>

                        <TabsContent value="dialogues" className="space-y-4 mt-4">
                          <div className="space-y-3">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={generateDialoguesFromPrompt}
                              disabled={isGeneratingDialogues || isGenerating || !!currentTask || !prompt.trim()}
                              className="w-full bg-gradient-to-r from-purple-500/20 to-pink-500/20 border-purple-500/50 text-purple-300 hover:from-purple-500/30 hover:to-pink-500/30"
                            >
                              {isGeneratingDialogues ? (
                                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />AI Generating...</>
                              ) : (
                                <><Wand2 className="w-4 h-4 mr-2" />AI Generate Dialogues</>
                              )}
                            </Button>
                            
                            <div className="flex items-center justify-between">
                              <Label className="text-slate-300">Character Lines</Label>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={addDialogue}
                                disabled={isGenerating || !!currentTask || settings.dialogues.length >= 5}
                                className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
                              >
                                <Plus className="w-4 h-4 mr-1" />Add
                              </Button>
                            </div>
                            
                            <ScrollArea className="h-48">
                              <div className="space-y-2 pr-2">
                                {settings.dialogues.map((dialogue) => (
                                  <div key={dialogue.id} className="p-2 bg-slate-900/50 rounded-lg border border-slate-600/50 space-y-2">
                                    <div className="flex items-center gap-2">
                                      <Input
                                        placeholder="Character"
                                        value={dialogue.character}
                                        onChange={(e) => updateDialogue(dialogue.id, 'character', e.target.value)}
                                        className="bg-slate-800 border-slate-600 text-white h-7 text-sm flex-1"
                                        disabled={isGenerating || !!currentTask}
                                      />
                                      <Select
                                        value={dialogue.voice}
                                        onValueChange={(v) => updateDialogue(dialogue.id, 'voice', v)}
                                        disabled={isGenerating || !!currentTask}
                                      >
                                        <SelectTrigger className="w-28 bg-slate-800 border-slate-600 text-white h-7 text-sm">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="bg-slate-800 border-slate-600">
                                          {TTS_VOICES.map(voice => (
                                            <SelectItem key={voice.value} value={voice.value} className="text-white text-sm">
                                              {voice.label}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      {settings.dialogues.length > 1 && (
                                        <Button variant="ghost" size="sm" onClick={() => removeDialogue(dialogue.id)} className="text-slate-400 hover:text-red-400 h-7 w-7 p-0">
                                          <Minus className="w-4 h-4" />
                                        </Button>
                                      )}
                                    </div>
                                    <Textarea
                                      placeholder="Line..."
                                      value={dialogue.text}
                                      onChange={(e) => updateDialogue(dialogue.id, 'text', e.target.value)}
                                      className="min-h-12 bg-slate-800 border-slate-600 text-white placeholder:text-slate-500 text-sm"
                                      disabled={isGenerating || !!currentTask}
                                    />
                                  </div>
                                ))}
                              </div>
                            </ScrollArea>
                          </div>
                        </TabsContent>
                      </Tabs>

                      {/* Voice & Speed */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-slate-300 text-sm flex items-center gap-1">
                            <Mic className="w-3 h-3" /> Voice
                          </Label>
                          <Select
                            value={settings.audio.voice}
                            onValueChange={(v) => setSettings(s => ({ ...s, audio: { ...s.audio, voice: v } }))}
                            disabled={isGenerating || !!currentTask}
                          >
                            <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-800 border-slate-600">
                              {TTS_VOICES.map(voice => (
                                <SelectItem key={voice.value} value={voice.value} className="text-white text-sm">
                                  {voice.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-slate-300 text-sm">Speed: {settings.audio.speed.toFixed(1)}x</Label>
                          <input
                            type="range"
                            min="0.5"
                            max="2.0"
                            step="0.1"
                            value={settings.audio.speed}
                            onChange={(e) => setSettings(s => ({ ...s, audio: { ...s.audio, speed: parseFloat(e.target.value) } }))}
                            disabled={isGenerating || !!currentTask}
                            className="w-full accent-purple-500"
                          />
                        </div>
                      </div>

                      {/* Audio Preview */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={generateAudioPreview}
                        disabled={isGeneratingAudio || isGenerating || !!currentTask}
                        className="w-full bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600"
                      >
                        {isGeneratingAudio ? (
                          <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating...</>
                        ) : (
                          <><Play className="w-4 h-4 mr-2" />Preview Audio</>
                        )}
                      </Button>
                      
                      {audioPreviewUrl && (
                        <audio ref={audioRef} src={audioPreviewUrl} controls className="w-full h-8" />
                      )}
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Video Settings */}
              <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Film className="w-5 h-5 text-pink-400" />
                    Video Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  {/* Visual Style */}
                  <div className="space-y-2">
                    <Label className="text-slate-300 flex items-center gap-2">
                      <Palette className="w-4 h-4 text-purple-400" /> Visual Style
                    </Label>
                    <Select
                      value={settings.style}
                      onValueChange={(v) => setSettings(s => ({ ...s, style: v }))}
                      disabled={isGenerating || !!currentTask}
                    >
                      <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-600 max-h-48">
                        {VISUAL_STYLES.map(style => (
                          <SelectItem key={style.value} value={style.value} className="text-white focus:bg-slate-700 py-2">
                            <div className="flex flex-col">
                              <span className="font-medium">{style.label}</span>
                              <span className="text-xs text-slate-400">{style.description}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Quality & Resolution */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-slate-300 text-sm">Quality</Label>
                      <Select
                        value={settings.quality}
                        onValueChange={(v) => setSettings(s => ({ ...s, quality: v as 'speed' | 'quality' }))}
                        disabled={isGenerating || !!currentTask}
                      >
                        <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-600">
                          <SelectItem value="quality" className="text-white">Quality (Best)</SelectItem>
                          <SelectItem value="speed" className="text-white">Speed (Fast)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-slate-300 text-sm">Resolution</Label>
                      <Select
                        value={settings.size}
                        onValueChange={(v) => setSettings(s => ({ ...s, size: v }))}
                        disabled={isGenerating || !!currentTask}
                      >
                        <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-600">
                          {VIDEO_SIZES.map(size => (
                            <SelectItem key={size.value} value={size.value} className="text-white text-sm">
                              {size.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Duration */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <Label className="text-slate-300">Duration</Label>
                      <Badge variant="outline" className="border-purple-500/50 text-purple-300">
                        {settings.duration === 5 ? '5 seconds' : '10 seconds'}
                      </Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={settings.duration === 5 ? 'default' : 'outline'}
                        onClick={() => setSettings(s => ({ ...s, duration: 5 }))}
                        disabled={isGenerating || !!currentTask}
                        className={`flex-1 text-sm ${settings.duration === 5 ? 'bg-purple-500 hover:bg-purple-600' : 'bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600'}`}
                      >
                        5 Seconds
                      </Button>
                      <Button
                        type="button"
                        variant={settings.duration === 10 ? 'default' : 'outline'}
                        onClick={() => setSettings(s => ({ ...s, duration: 10 }))}
                        disabled={isGenerating || !!currentTask}
                        className={`flex-1 text-sm ${settings.duration === 10 ? 'bg-purple-500 hover:bg-purple-600' : 'bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600'}`}
                      >
                        10 Seconds
                      </Button>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-amber-400 bg-amber-500/10 p-2 rounded-lg">
                      <Info className="w-4 h-4 shrink-0" />
                      <span>API supports 5s or 10s clips. Longer videos require multiple clips.</span>
                    </div>
                  </div>

                  {/* FPS */}
                  <div className="space-y-2">
                    <Label className="text-slate-300 text-sm">Frame Rate</Label>
                    <Select
                      value={settings.fps.toString()}
                      onValueChange={(v) => setSettings(s => ({ ...s, fps: parseInt(v) }))}
                      disabled={isGenerating || !!currentTask}
                    >
                      <SelectTrigger className="bg-slate-900/50 border-slate-600 text-white text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-600">
                        <SelectItem value="30" className="text-white text-sm">30 FPS</SelectItem>
                        <SelectItem value="60" className="text-white text-sm">60 FPS (Smoother)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button
                    onClick={generateVideo}
                    disabled={isGenerating || !!currentTask || !prompt.trim()}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-6 text-lg transition-all duration-300 disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <><Loader2 className="w-5 h-5 mr-2 animate-spin" />Starting...</>
                    ) : currentTask ? (
                      <><Loader2 className="w-5 h-5 mr-2 animate-spin" />Generating...</>
                    ) : (
                      <><Sparkles className="w-5 h-5 mr-2" />Generate Video{settings.audio.enabled && ' with Audio'}</>
                    )}
                  </Button>
                </CardFooter>
              </Card>

              {/* Setup Info Card */}
              <Card className="bg-gradient-to-br from-blue-900/30 to-purple-900/30 border-blue-500/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white text-base">
                    <Info className="w-5 h-5 text-blue-400" />
                    Free Video Generation Setup
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-slate-300">
                    This app uses Hugging Face&apos;s free inference API for video generation.
                  </p>
                  <div className="space-y-2 text-sm">
                    <p className="text-slate-400 font-medium">To enable video generation:</p>
                    <ol className="list-decimal list-inside space-y-1 text-slate-400">
                      <li>Create a free account at <span className="text-blue-400">huggingface.co</span></li>
                      <li>Go to Settings → Access Tokens</li>
                      <li>Create a new token (read access)</li>
                      <li>Add to <code className="bg-slate-800 px-1.5 py-0.5 rounded text-xs">.env.local</code> as <code className="bg-slate-800 px-1.5 py-0.5 rounded text-xs">HUGGINGFACE_API_TOKEN</code></li>
                      <li>Restart the dev server</li>
                    </ol>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <Badge variant="outline" className="border-green-500/50 text-green-400">
                      Free Tier Available
                    </Badge>
                    <Badge variant="outline" className="border-blue-500/50 text-blue-400">
                      No Credit Card
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Current Task Progress */}
              {currentTask && (
                <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur-sm border-l-4 border-l-purple-500">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white text-lg">Generation in Progress</CardTitle>
                      {getStatusBadge(currentTask.status)}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-slate-400 line-clamp-2">{currentTask.prompt}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                        {VISUAL_STYLES.find(s => s.value === currentTask.settings.style)?.label}
                      </Badge>
                      <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                        {formatDuration(currentTask.settings.duration)}
                      </Badge>
                      {currentTask.settings.audio.enabled && (
                        <Badge variant="outline" className="text-xs border-emerald-600 text-emerald-400">
                          <Music className="w-3 h-3 mr-1" />Audio
                        </Badge>
                      )}
                      {currentTask.totalClips && currentTask.totalClips > 1 && (
                        <Badge variant="outline" className="text-xs border-purple-500/50 text-purple-300">
                          {currentTask.completedClips || 0}/{currentTask.totalClips} clips
                        </Badge>
                      )}
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">Progress</span>
                        <span className="text-purple-400">{currentTask.progress}%</span>
                      </div>
                      <Progress value={currentTask.progress} className="h-2 bg-slate-700 [&>div]:bg-gradient-to-r [&>div]:from-purple-500 [&>div]:to-pink-500" />
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <AlertCircle className="w-4 h-4" />
                      <span>Video generation typically takes 1-3 minutes</span>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Panel - History */}
            <div className="space-y-6">
              <Card className="bg-slate-800/50 border-slate-700/50 backdrop-blur-sm h-full">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-white">
                        <MonitorPlay className="w-5 h-5 text-pink-400" />
                        Generated Videos
                      </CardTitle>
                      <CardDescription className="text-slate-400">
                        {videoHistory.length} video{videoHistory.length !== 1 ? 's' : ''} in history
                      </CardDescription>
                    </div>
                    {videoHistory.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearHistory}
                        className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />Clear
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {videoHistory.length === 0 ? (
                    <div className="text-center py-16">
                      <div className="p-4 bg-slate-700/30 rounded-full w-fit mx-auto mb-4">
                        <Video className="w-12 h-12 text-slate-500" />
                      </div>
                      <h3 className="text-lg font-medium text-slate-300 mb-2">No videos yet</h3>
                      <p className="text-sm text-slate-500 max-w-sm mx-auto">
                        Enter a prompt and generate your first video. AI will auto-generate narration.
                      </p>
                    </div>
                  ) : (
                    <ScrollArea className="h-[600px] pr-4">
                      <div className="space-y-4">
                        {videoHistory.map((video, index) => (
                          <Card key={video.id || `video-${index}`} className="bg-slate-900/50 border-slate-700/50 overflow-hidden">
                            {video.videoUrls && video.videoUrls.length > 1 ? (
                              <MultiClipVideoDisplay videoUrls={video.videoUrls} audioUrl={video.audioUrl} />
                            ) : video.videoUrl ? (
                              <SyncedVideoPlayer videoUrl={video.videoUrl} audioUrl={video.audioUrl} />
                            ) : null}
                            <CardContent className="p-4 space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm text-slate-300 line-clamp-2">{video.prompt}</p>
                                {getStatusBadge(video.status)}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <Badge variant="outline" className="text-xs border-slate-600 text-slate-400">
                                  {VISUAL_STYLES.find(s => s.value === video.settings.style)?.label}
                                </Badge>
                                <Separator orientation="vertical" className="h-3 bg-slate-600" />
                                <span>{video.settings.size}</span>
                                <Separator orientation="vertical" className="h-3 bg-slate-600" />
                                <span>{formatDuration(video.settings.duration)}</span>
                                {video.settings.audio.enabled && (
                                  <>
                                    <Separator orientation="vertical" className="h-3 bg-slate-600" />
                                    <Badge variant="outline" className="text-xs border-emerald-600 text-emerald-400">
                                      <Music className="w-3 h-3 mr-1" />Audio
                                    </Badge>
                                  </>
                                )}
                                {video.videoUrls && video.videoUrls.length > 1 && (
                                  <>
                                    <Separator orientation="vertical" className="h-3 bg-slate-600" />
                                    <Badge variant="outline" className="text-xs border-purple-500/50 text-purple-300">
                                      {video.videoUrls.length} clips
                                    </Badge>
                                  </>
                                )}
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-slate-500">
                                  {new Date(video.createdAt).toLocaleString()}
                                </span>
                                {video.videoUrl && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="bg-slate-700/50 border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                                  >
                                    <a href={video.videoUrl} download target="_blank" rel="noopener noreferrer">
                                      <Download className="w-4 h-4 mr-1" />Download
                                    </a>
                                  </Button>
                                )}
                              </div>
                              {video.error && <p className="text-xs text-red-400">{video.error}</p>}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-700/50 bg-slate-900/50 backdrop-blur-sm mt-auto">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>AI Video Studio - Auto-Generated Characters & Narration</span>
              <span>Powered by AI Video & LLM</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
