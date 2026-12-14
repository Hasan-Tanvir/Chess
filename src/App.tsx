import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Chess, type Square } from 'chess.js'
import { Activity, ArrowLeft, ArrowRight, Bookmark, BookOpen, ChevronDown, CircleHelp, Crown, Download, Gauge, Lightbulb, Moon, RotateCcw, Sparkles, Sun, Swords, Undo2, Upload } from 'lucide-react'
import './assets/chessground-cburnett.css'
import './App.css'

type View = 'play' | 'openings' | 'progress' | 'saved'
type Level = 'beginner' | 'club' | 'advanced'
type Theme = 'light' | 'dark'
type MoveGrade = 'Best' | 'Excellent' | 'Good' | 'Inaccuracy' | 'Mistake' | 'Blunder'
type SavedGame = {
  id: string
  updatedAt: string
  level: Level
  fen: string
  pgn: string
  san: string[]
  status: 'saved' | 'complete'
  reviewedMove?: string
  moveGrade?: MoveGrade | null
}
type StoredWorkspace = {
  version: 1
  games: SavedGame[]
  currentGameId: string
  completedGames: number
  studiedOpenings: string[]
  blunderWarnings: boolean
  showMoveTypes: boolean
  theme: Theme
}

const levels: { id: Level; label: string; skill: number; depth: number }[] = [
  { id: 'beginner', label: 'Beginner', skill: 2, depth: 8 },
  { id: 'club', label: 'Club player', skill: 8, depth: 12 },
  { id: 'advanced', label: 'Advanced', skill: 16, depth: 16 },
]

const openings = [
  { id: 'italian', name: 'Italian Game', eco: 'C50', style: 'Open game', description: 'A natural way to develop quickly and build pressure on f7.', main: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'], variation: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'], variationName: 'Two Knights Defense' },
  { id: 'sicilian', name: 'Sicilian Defense', eco: 'B20', style: 'Counterattack', description: 'Fight for the center from the flank and create asymmetric play.', main: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6'], variation: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'e5'], variationName: 'Sveshnikov idea' },
  { id: 'queens-gambit', name: "Queen's Gambit", eco: 'D06', style: 'Strategic', description: 'Offer a pawn to seize space and shape the center.', main: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7'], variation: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'c5'], variationName: 'Semi-Tarrasch setup' },
]

const SAVE_KEY = 'endgame.workspace.v1'
const moveGrades: MoveGrade[] = ['Best', 'Excellent', 'Good', 'Inaccuracy', 'Mistake', 'Blunder']
const PIECE_NAMES: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

function createGameId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function isSavedGame(value: unknown): value is SavedGame {
  if (!value || typeof value !== 'object') return false
  const game = value as Partial<SavedGame>
  if (
    typeof game.id !== 'string' || typeof game.updatedAt !== 'string' ||
    !levels.some((level) => level.id === game.level) || typeof game.fen !== 'string' ||
    typeof game.pgn !== 'string' || !Array.isArray(game.san) ||
    !game.san.every((move) => typeof move === 'string') ||
    (game.status !== 'saved' && game.status !== 'complete') ||
    (game.reviewedMove !== undefined && typeof game.reviewedMove !== 'string') ||
    (game.moveGrade !== undefined && game.moveGrade !== null && !moveGrades.includes(game.moveGrade))
  ) return false
  try {
    if (game.pgn) {
      const replay = new Chess()
      replay.loadPgn(game.pgn)
    } else {
      new Chess(game.fen)
    }
    return true
  } catch {
    return false
  }
}

function restoreGame(savedGame: SavedGame) {
  const game = new Chess()
  if (savedGame.pgn) game.loadPgn(savedGame.pgn)
  else game.load(savedGame.fen)
  return game
}

function loadWorkspace() {
  const emptyGame = new Chess()
  const emptyWorkspace = {
    game: emptyGame,
    games: [] as SavedGame[],
    currentGameId: createGameId(),
    currentLevel: 'beginner' as Level,
    completedGames: 0,
    studiedOpenings: [] as string[],
    blunderWarnings: true,
    showMoveTypes: true,
    theme: 'light' as Theme,
    reviewedMove: '',
    moveGrade: null as MoveGrade | null,
  }
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return emptyWorkspace
    const stored = JSON.parse(raw) as Partial<StoredWorkspace>
    if (stored.version !== 1 || !Array.isArray(stored.games)) return emptyWorkspace
    const games = stored.games.filter(isSavedGame).slice(0, 10)
    const currentGame = games.find((game) => game.id === stored.currentGameId)
    const restoredGame = currentGame ? restoreGame(currentGame) : emptyGame
    return {
      game: restoredGame,
      games,
      currentGameId: currentGame?.id ?? createGameId(),
      currentLevel: currentGame?.level ?? 'beginner' as Level,
      completedGames: Number.isInteger(stored.completedGames) ? Math.max(0, stored.completedGames as number) : 0,
      studiedOpenings: Array.isArray(stored.studiedOpenings) ? stored.studiedOpenings.filter((id): id is string => typeof id === 'string') : [],
      blunderWarnings: typeof stored.blunderWarnings === 'boolean' ? stored.blunderWarnings : true,
      showMoveTypes: typeof stored.showMoveTypes === 'boolean' ? stored.showMoveTypes : true,
      theme: stored.theme === 'dark' ? 'dark' as Theme : 'light' as Theme,
      reviewedMove: currentGame?.reviewedMove ?? '',
      moveGrade: currentGame?.moveGrade ?? null,
    }
  } catch {
    return emptyWorkspace
  }
}

function formatPrincipalVariation(fen: string, line: string) {
  const game = new Chess(fen)
  return line.split(' ').slice(0, 5).map((uciMove) => {
    const move = game.move({ from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] ?? 'q' })
    return move?.san ?? uciMove
  }).join(' ')
}

function App() {
  const [initialWorkspace] = useState(loadWorkspace)
  const gameRef = useRef(initialWorkspace.game)
  const workerRef = useRef<Worker | null>(null)
  const activeFenRef = useRef('')
  const evalRef = useRef<number | null>(null)
  const moveStartEvalRef = useRef<number | null>(null)
  const searchBusyRef = useRef(false)
  const stopRequestedRef = useRef(false)
  const queuedSearchRef = useRef<{ fen: string; skill: number; depth: number } | null>(null)
  const [fen, setFen] = useState(initialWorkspace.game.fen())
  const [moves, setMoves] = useState(() => initialWorkspace.game.history({ verbose: true }))
  const [view, setView] = useState<View>('play')
  const viewRef = useRef(view)
  const [theme, setTheme] = useState<Theme>(initialWorkspace.theme)
  const [level, setLevel] = useState<Level>(initialWorkspace.currentLevel)
  const [engineReady, setEngineReady] = useState(false)
  const [engineStatus, setEngineStatus] = useState('Starting engine')
  const [evaluation, setEvaluation] = useState<number | null>(null)
  const [bestLine, setBestLine] = useState('Waiting for position')
  const [bestMoveUci, setBestMoveUci] = useState('')
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null)
  const [legalTargets, setLegalTargets] = useState<Square[]>([])
  const [lastMove, setLastMove] = useState<[Square, Square] | null>(null)
  const [feedback, setFeedback] = useState('Make a move to begin your lesson.')
  const [reviewedMove, setReviewedMove] = useState(initialWorkspace.reviewedMove)
  const [moveGrade, setMoveGrade] = useState<MoveGrade | null>(initialWorkspace.moveGrade)
  const [blunderWarnings, setBlunderWarnings] = useState(initialWorkspace.blunderWarnings)
  const [showMoveTypes, setShowMoveTypes] = useState(initialWorkspace.showMoveTypes)
  const [blunderWarning, setBlunderWarning] = useState(false)
  const [completedGames, setCompletedGames] = useState(initialWorkspace.completedGames)
  const [savedGames, setSavedGames] = useState(initialWorkspace.games)
  const [currentGameId, setCurrentGameId] = useState(initialWorkspace.currentGameId)
  const [studiedOpenings, setStudiedOpenings] = useState(initialWorkspace.studiedOpenings)
  const currentGameIdRef = useRef(initialWorkspace.currentGameId)
  const levelRef = useRef(initialWorkspace.currentLevel)
  const blunderWarningsRef = useRef(initialWorkspace.blunderWarnings)
  const showMoveTypesRef = useRef(initialWorkspace.showMoveTypes)
  const reviewedMoveRef = useRef(initialWorkspace.reviewedMove)
  const moveGradeRef = useRef<MoveGrade | null>(initialWorkspace.moveGrade)
  const moveWasBestRef = useRef(false)
  const importInputRef = useRef<HTMLInputElement | null>(null)
  const [openingId, setOpeningId] = useState(openings[0].id)
  const [openingVariation, setOpeningVariation] = useState(false)
  const [studyPly, setStudyPly] = useState(0)

  const currentOpening = openings.find((opening) => opening.id === openingId) ?? openings[0]
  const boardPosition = new Chess(fen)
  const currentLine = openingVariation ? currentOpening.variation : currentOpening.main
  const currentLevel = levels.find((item) => item.id === level) ?? levels[0]
  const totalSavedMoves = savedGames.reduce((total, game) => total + game.san.length, 0)
  const bestLineMoves = bestLine === 'Waiting for position' ? [] : bestLine.split(' ').filter(Boolean)
  const bestMove = bestLineMoves[0] ?? '--'
  const bestContinuation = bestLineMoves.slice(1).join(' ') || (bestLineMoves.length ? 'No continuation available' : 'Waiting for engine analysis')
  const bestMovePosition = bestMoveUci.length >= 4 ? `${bestMoveUci.slice(0, 2)} → ${bestMoveUci.slice(2, 4)}` : 'Engine thinking'

  function makeCurrentSave(levelOverride = levelRef.current): SavedGame {
    const game = gameRef.current
    return {
      id: currentGameIdRef.current,
      updatedAt: new Date().toISOString(),
      level: levelOverride,
      fen: game.fen(),
      pgn: game.pgn(),
      san: game.history(),
      status: game.isGameOver() ? 'complete' : 'saved',
      reviewedMove: reviewedMoveRef.current,
      moveGrade: moveGradeRef.current,
    }
  }

  useEffect(() => {
    currentGameIdRef.current = currentGameId
  }, [currentGameId])

  useEffect(() => {
    levelRef.current = level
  }, [level])

  useEffect(() => {
    blunderWarningsRef.current = blunderWarnings
  }, [blunderWarnings])

  useEffect(() => {
    showMoveTypesRef.current = showMoveTypes
  }, [showMoveTypes])

  useEffect(() => {
    const workspace: StoredWorkspace = { version: 1, games: savedGames, currentGameId, completedGames, studiedOpenings, blunderWarnings, showMoveTypes, theme }
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(workspace))
    } catch {
      console.warn('Unable to persist Endgame saves in local storage.')
    }
  }, [savedGames, currentGameId, completedGames, studiedOpenings, blunderWarnings, showMoveTypes, theme])

  function startEngineSearch(search: { fen: string; skill: number; depth: number }) {
    const worker = workerRef.current
    if (!worker) return
    activeFenRef.current = search.fen
    searchBusyRef.current = true
    worker.postMessage(`setoption name Skill Level value ${search.skill}`)
    worker.postMessage(`position fen ${search.fen}`)
    worker.postMessage(`go depth ${search.depth}`)
    setEngineStatus('Analysing position')
  }

  useEffect(() => {
    viewRef.current = view
  }, [view])

  useEffect(() => {
    const worker = new Worker('/stockfish-19-lite-single.js')
    workerRef.current = worker
    worker.onmessage = (event: MessageEvent<string>) => {
      const line = event.data
      if (line === 'uciok') {
        worker.postMessage('isready')
      } else if (line === 'readyok') {
        setEngineReady(true)
        setEngineStatus('Engine ready')
      } else if (line.startsWith('info ')) {
        const scoreMatch = line.match(/score (cp|mate) (-?\d+)/)
        const pvMatch = line.match(/\spv (.+)$/)
        if (scoreMatch) {
          const rawScore = scoreMatch[1] === 'mate' ? (Number(scoreMatch[2]) > 0 ? 10 : -10) : Number(scoreMatch[2]) / 100
          const whiteScore = activeFenRef.current.split(' ')[1] === 'b' ? -rawScore : rawScore
          evalRef.current = whiteScore
          setEvaluation(whiteScore)
        }
        if (pvMatch) {
          const pvMoves = pvMatch[1].split(' ')
          setBestMoveUci(pvMoves[0] ?? '')
          setBestLine(formatPrincipalVariation(activeFenRef.current, pvMatch[1]))
        }
      } else if (line.startsWith('bestmove ')) {
        const searchFen = activeFenRef.current
        searchBusyRef.current = false
        if (stopRequestedRef.current) {
          stopRequestedRef.current = false
          const nextSearch = queuedSearchRef.current
          queuedSearchRef.current = null
          if (nextSearch) startEngineSearch(nextSearch)
          return
        }
        setEngineStatus('Engine ready')
        if (!searchFen || gameRef.current.fen() !== searchFen || viewRef.current !== 'play') return
        if (searchFen.split(' ')[1] !== 'b') return
        const uciMove = line.split(' ')[1]
        if (!uciMove || uciMove === '(none)') return
        const move = gameRef.current.move({ from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] ?? 'q' })
        if (!move) return
        gradeLastMove()
        setBestLine('Waiting for position')
        setBestMoveUci('')
        setFen(gameRef.current.fen())
        setMoves(gameRef.current.history({ verbose: true }))
        setLastMove([move.from, move.to])
        saveCurrentGame(undefined, false)
        setEngineStatus('Engine ready')
        if (gameRef.current.isGameOver()) setCompletedGames((count) => count + 1)
      }
    }
    worker.postMessage('uci')
    return () => {
      worker.terminate()
      workerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!engineReady || !workerRef.current) return
    const worker = workerRef.current
    const search = { fen: new Chess(fen).fen(), skill: currentLevel.skill, depth: currentLevel.depth }
    if (searchBusyRef.current) {
      queuedSearchRef.current = search
      if (!stopRequestedRef.current) {
        stopRequestedRef.current = true
        worker.postMessage('stop')
      }
    } else {
      startEngineSearch(search)
    }
  }, [fen, level, view, engineReady, currentLevel.depth, currentLevel.skill])

  function gradeLastMove() {
    const before = moveStartEvalRef.current
    const after = evalRef.current
    moveStartEvalRef.current = null
    if (before === null || after === null) {
      setBlunderWarning(false)
      moveGradeRef.current = null
      setMoveGrade(null)
      setFeedback('Position analysed. Look for active pieces and king safety.')
      return
    }
    const loss = before - after
    const grade: MoveGrade = moveWasBestRef.current ? 'Best'
      : loss < -0.6 ? 'Excellent'
        : loss <= 0.15 ? 'Good'
          : loss <= 0.6 ? 'Inaccuracy'
            : loss <= 1.5 ? 'Mistake' : 'Blunder'
    moveWasBestRef.current = false
    moveGradeRef.current = grade
    setMoveGrade(grade)
    const warn = grade === 'Blunder' && blunderWarningsRef.current
    setBlunderWarning(warn)
    const tip = loss <= 0.15 ? 'You kept the position healthy. Keep developing with tempo.' : 'Check for undefended pieces and forcing replies before committing.'
    const prefix = warn ? 'Blunder warning. ' : showMoveTypesRef.current ? `${grade}. ` : ''
    setFeedback(`${prefix}${tip}`)
  }

  function applyMove(from: Square, to: Square) {
    const game = new Chess(fen)
    if (game.turn() !== 'w' || game.isGameOver()) return
    moveStartEvalRef.current = evalRef.current
    const move = game.move({ from, to, promotion: 'q' })
    if (!move) return
    gameRef.current = game
    moveWasBestRef.current = move.san === bestMove
    reviewedMoveRef.current = move.san
    moveGradeRef.current = null
    setReviewedMove(move.san)
    setMoveGrade(null)
    if (game.isGameOver()) setCompletedGames((count) => count + 1)
    setBlunderWarning(false)
    setFeedback('Move played. Stockfish is checking your idea...')
    setLastMove([move.from, move.to])
    setSelectedSquare(null)
    setLegalTargets([])
    setFen(game.fen())
    setMoves(game.history({ verbose: true }))
    saveCurrentGame(undefined, false)
  }

  function handleSquareClick(square: Square) {
    const game = new Chess(fen)
    if (view !== 'play' || game.turn() !== 'w' || game.isGameOver()) return
    if (selectedSquare && legalTargets.includes(square)) {
      applyMove(selectedSquare, square)
      return
    }
    const piece = game.get(square)
    if (piece?.color === 'w') {
      setSelectedSquare(square)
      setLegalTargets(game.moves({ square, verbose: true }).map((move) => move.to))
    } else {
      setSelectedSquare(null)
      setLegalTargets([])
    }
  }

  function resetGame() {
    if (gameRef.current.history().length > 0) {
      const snapshot = makeCurrentSave()
      setSavedGames((current) => [snapshot, ...current.filter((game) => game.id !== snapshot.id)].slice(0, 10))
    }
    gameRef.current = new Chess()
    setCurrentGameId(createGameId())
    evalRef.current = null
    moveStartEvalRef.current = null
    setFen(gameRef.current.fen())
    setMoves([])
    setLastMove(null)
    setSelectedSquare(null)
    setLegalTargets([])
    setEvaluation(null)
    setBlunderWarning(false)
    reviewedMoveRef.current = ''
    moveGradeRef.current = null
    setReviewedMove('')
    setMoveGrade(null)
    moveWasBestRef.current = false
    setFeedback('Make a move to begin your lesson.')
    setView('play')
  }

  function saveCurrentGame(levelOverride?: Level, announce = true) {
    const snapshot = makeCurrentSave(levelOverride ?? levelRef.current)
    setSavedGames((current) => [snapshot, ...current.filter((game) => game.id !== snapshot.id)].slice(0, 10))
    if (announce) setFeedback('Position saved to your game library.')
  }

  function resumeSavedGame(savedGame: SavedGame) {
    const game = restoreGame(savedGame)
    gameRef.current = game
    setCurrentGameId(savedGame.id)
    setFen(game.fen())
    setMoves(game.history({ verbose: true }))
    setLevel(savedGame.level)
    setEvaluation(null)
    setBlunderWarning(false)
    reviewedMoveRef.current = savedGame.reviewedMove ?? ''
    moveGradeRef.current = savedGame.moveGrade ?? null
    setReviewedMove(reviewedMoveRef.current)
    setMoveGrade(moveGradeRef.current)
    moveWasBestRef.current = false
    setLastMove(game.history({ verbose: true }).slice(-1).map((move) => [move.from, move.to] as [Square, Square])[0] ?? null)
    setSelectedSquare(null)
    setLegalTargets([])
    setFeedback('Game resumed from your saved position.')
    setView('play')
  }

  function exportGames() {
    const snapshot = makeCurrentSave()
    const games = [snapshot, ...savedGames.filter((game) => game.id !== snapshot.id)].slice(0, 10)
    const backup: StoredWorkspace = { version: 1, games, currentGameId, completedGames, studiedOpenings, blunderWarnings, showMoveTypes, theme }
    setSavedGames(games)
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'endgame-saves.json'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function importGames(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result)) as Partial<StoredWorkspace>
        if (imported.version !== 1 || !Array.isArray(imported.games)) throw new Error('Invalid save file')
        const games = imported.games.filter(isSavedGame).slice(0, 10)
        if (games.length === 0) throw new Error('No valid games in save file')
        const activeGame = games.find((game) => game.id === imported.currentGameId) ?? games[0]
        const game = restoreGame(activeGame)
        gameRef.current = game
        setSavedGames(games)
        setCurrentGameId(activeGame.id)
        setCompletedGames(Number.isInteger(imported.completedGames) ? Math.max(0, imported.completedGames as number) : 0)
        setStudiedOpenings(Array.isArray(imported.studiedOpenings) ? imported.studiedOpenings.filter((id): id is string => typeof id === 'string') : [])
        reviewedMoveRef.current = activeGame.reviewedMove ?? ''
        moveGradeRef.current = activeGame.moveGrade ?? null
        setReviewedMove(reviewedMoveRef.current)
        setMoveGrade(moveGradeRef.current)
        moveWasBestRef.current = false
        const importBlunderWarnings = typeof imported.blunderWarnings === 'boolean' ? imported.blunderWarnings : true
        const importShowMoveTypes = typeof imported.showMoveTypes === 'boolean' ? imported.showMoveTypes : true
        blunderWarningsRef.current = importBlunderWarnings
        showMoveTypesRef.current = importShowMoveTypes
        setBlunderWarnings(importBlunderWarnings)
        setShowMoveTypes(importShowMoveTypes)
        setTheme(imported.theme === 'dark' ? 'dark' : 'light')
        setBlunderWarning(false)
        setLevel(activeGame.level)
        setFen(game.fen())
        setMoves(game.history({ verbose: true }))
        setEvaluation(null)
        setLastMove(game.history({ verbose: true }).slice(-1).map((move) => [move.from, move.to] as [Square, Square])[0] ?? null)
        setFeedback('Backup imported. Your saved game is ready to resume.')
        setView('play')
      } catch {
        setFeedback('This backup file is invalid or contains no saved games.')
      }
    }
    reader.readAsText(file)
  }

  function undoMove() {
    const game = gameRef.current
    if (game.history().length === 0) return
    game.undo()
    if (game.turn() === 'b' && game.history().length > 0) game.undo()
    const history = game.history({ verbose: true })
    setFen(game.fen())
    setMoves(history)
    reviewedMoveRef.current = ''
    moveGradeRef.current = null
    moveWasBestRef.current = false
    setReviewedMove('')
    setMoveGrade(null)
    setBlunderWarning(false)
    saveCurrentGame(undefined, false)
    setLastMove(history.length ? [history[history.length - 1].from, history[history.length - 1].to] : null)
    setFeedback('Take another look at that position.')
  }

  function setOpening(id: string) {
    const game = new Chess()
    gameRef.current = game
    setOpeningId(id)
    setOpeningVariation(false)
    setStudyPly(0)
    setFen(game.fen())
    setMoves([])
    setLastMove(null)
  }

  function showStudyPosition(ply: number, variation = openingVariation) {
    const line = variation ? currentOpening.variation : currentOpening.main
    const game = new Chess()
    for (const san of line.slice(0, ply)) game.move(san)
    gameRef.current = game
    const history = game.history({ verbose: true })
    setFen(game.fen())
    setMoves(history)
    setStudyPly(ply)
    setLastMove(history.length ? [history[history.length - 1].from, history[history.length - 1].to] : null)
    setSelectedSquare(null)
    setLegalTargets([])
  }

  function chooseVariation(variation: boolean) {
    setOpeningVariation(variation)
    showStudyPosition(Math.min(studyPly, currentOpening[variation ? 'variation' : 'main'].length), variation)
  }

  function trainOpening() {
    if (gameRef.current.history().length > 0) {
      const snapshot = makeCurrentSave()
      setSavedGames((current) => [snapshot, ...current.filter((game) => game.id !== snapshot.id)].slice(0, 10))
    }
    const game = new Chess()
    setCurrentGameId(createGameId())
    for (const san of currentLine) game.move(san)
    gameRef.current = game
    reviewedMoveRef.current = ''
    moveGradeRef.current = null
    moveWasBestRef.current = false
    setReviewedMove('')
    setMoveGrade(null)
    setBlunderWarning(false)
    const history = game.history({ verbose: true })
    setFen(game.fen())
    setMoves(history)
    setLastMove(history.length ? [history[history.length - 1].from, history[history.length - 1].to] : null)
    setFeedback(`Opening loaded: ${currentOpening.name}. Find a plan for the next move.`)
    setStudiedOpenings((current) => current.includes(currentOpening.id) ? current : [...current, currentOpening.id])
    setView('play')
  }

  const scoreText = evaluation === null ? '--' : `${evaluation > 0 ? '+' : ''}${evaluation.toFixed(1)}`
  const sideToMove = boardPosition.turn() === 'w' ? 'White to move · Your turn' : 'Black to move · Stockfish'
  const mobileMoveType = showMoveTypes ? moveGrade ?? (reviewedMove ? 'Review pending' : 'No move yet') : 'Move type hidden'
  const gameResult = boardPosition.isCheckmate()
    ? boardPosition.turn() === 'w' ? 'Checkmate. Engine wins.' : 'Checkmate. You win!'
    : boardPosition.isDraw() ? 'Draw game' : null

  return (
    <div className="app-shell" data-theme={theme}>
      <header className="topbar">
        <a className="brand" href="#home" onClick={(event) => event.preventDefault()} aria-label="Endgame home"><span className="brand-mark"><Crown size={18} strokeWidth={2.2} /></span><span>ENDGAME<span className="brand-period">.</span></span></a>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={view === 'play' ? 'nav-item active' : 'nav-item'} onClick={() => setView('play')}><Swords size={16} /> Play</button>
          <button className={view === 'openings' ? 'nav-item active' : 'nav-item'} onClick={() => setView('openings')}><BookOpen size={16} /> Openings</button>
          <button className={view === 'saved' ? 'nav-item saved-nav active' : 'nav-item saved-nav'} aria-label="Saved games" title="Saved games" onClick={() => setView('saved')}><Bookmark size={16} /> Saved</button>
          <button className={view === 'progress' ? 'nav-item active' : 'nav-item'} onClick={() => setView('progress')}><Activity size={16} /> Progress</button>
        </nav>
        <div className="profile-chip"><button className="theme-toggle" title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'} aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'} onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}</button><span className="profile-dot">H</span><span className="profile-name">Learner</span><ChevronDown size={14} /></div>
      </header>

      <main className="workspace">
        <section className="page-heading"><div><p className="eyebrow">YOUR TRAINING ROOM <span className="eyebrow-line" /></p><h1>{view === 'play' ? 'Play & improve' : view === 'openings' ? 'Opening library' : view === 'saved' ? 'Saved games' : 'Your progress'}</h1><p className="page-subtitle">{view === 'play' ? 'Every move is a chance to learn something.' : view === 'openings' ? 'Build a repertoire, one idea at a time.' : view === 'saved' ? 'Pick up where you left off.' : 'Small, consistent gains make a stronger player.'}</p></div><button className="help-button" title="Training guide" aria-label="Training guide"><CircleHelp size={18} /></button></section>

        {view === 'progress' ? (
          <section className="progress-view">
            <div className="progress-main"><div className="progress-title"><div><p className="eyebrow">YOUR TRAINING</p><h2>Keep your progress moving.</h2></div><div className="streak-icon"><Sparkles size={20} /></div></div><div className="stat-grid"><div className="stat-cell"><span>Games completed</span><strong>{completedGames}</strong><small>saved automatically</small></div><div className="stat-cell"><span>Moves saved</span><strong>{totalSavedMoves}</strong><small>across your library</small></div><div className="stat-cell"><span>Openings practiced</span><strong>{studiedOpenings.length}</strong><small>unique lessons</small></div><div className="stat-cell"><span>Current level</span><strong className="stat-level">{currentLevel.label}</strong><small>engine strength</small></div></div></div>
            <div className="focus-panel"><p className="eyebrow">NEXT UP</p><h3>Make your pieces work together.</h3><p>Develop minor pieces before moving the same piece twice. It is the simplest way to reach a playable middlegame.</p><button className="text-action" onClick={() => setView('openings')}>Study an opening <ArrowRight size={15} /></button></div>
          </section>
        ) : view === 'saved' ? (
          <section className="saved-view">
            <div className="saved-toolbar"><div><p className="eyebrow">YOUR LIBRARY · {savedGames.length}/10</p><h2>Resume a position</h2><p>Games and progress autosave on this device. Export a backup to move them to another device.</p></div><div className="saved-actions"><button className="subtle-button" onClick={() => saveCurrentGame()}><Bookmark size={15} /> Save now</button><button className="subtle-button" onClick={exportGames}><Download size={15} /> Export</button><button className="subtle-button" onClick={() => importInputRef.current?.click()}><Upload size={15} /> Import</button><input ref={importInputRef} className="file-input" type="file" accept="application/json,.json" onChange={importGames} aria-label="Import saved games" /></div></div>
            {savedGames.length ? <div className="saved-list">{savedGames.map((game) => <article className="saved-row" key={game.id}><div className="saved-row-main"><span className={`saved-state ${game.id === currentGameId ? 'current' : ''}`}>{game.id === currentGameId ? 'CURRENT' : game.status === 'complete' ? 'COMPLETE' : 'SAVED'}</span><strong>{game.san.length ? `${Math.ceil(game.san.length / 2)} turns · ${game.san.slice(-2).join(' ')}` : 'Starting position'}</strong><span>{levels.find((item) => item.id === game.level)?.label} · {new Date(game.updatedAt).toLocaleString()}</span></div><button className="resume-button" onClick={() => resumeSavedGame(game)}><ArrowRight size={15} /> Resume</button></article>)}</div> : <div className="saved-empty"><Bookmark size={22} /><strong>No saved games yet</strong><span>Your current position will appear here after your first move.</span></div>}
          </section>
        ) : (
          <div className="training-layout">
            <aside className="left-rail">
              {view === 'play' ? <>
                <div className="rail-heading"><div className="section-icon"><Gauge size={17} /></div><div><h2>Engine level</h2><p>Choose your opponent</p></div></div>
                <div className="level-list" role="group" aria-label="Engine difficulty">{levels.map((item, index) => <button key={item.id} className={level === item.id ? 'level-option selected' : 'level-option'} onClick={() => { setLevel(item.id); levelRef.current = item.id; saveCurrentGame(item.id, false) }}><span className="level-number">0{index + 1}</span><span>{item.label}</span><span className="level-radio" /></button>)}</div>
                <div className="rail-divider" />
                <div className="rail-heading opening-day-heading"><div className="section-icon warm"><Lightbulb size={17} /></div><div><h2>Opening of the day</h2><p>A useful pattern to know</p></div></div>
                <button className="opening-teaser" onClick={() => { setView('openings'); setOpening(openings[0].id) }}><span className="teaser-eco">C50 · OPEN GAME</span><strong>Italian Game</strong><span>Develop quickly. Put pressure on f7.</span><span className="teaser-link">Explore line <ArrowRight size={14} /></span></button>
                <div className="rail-note"><span className="note-mark">i</span><span>Engine feedback arrives after every move. Take your time.</span></div>
              </> : <>
                <div className="rail-heading"><div className="section-icon"><BookOpen size={17} /></div><div><h2>Opening guide</h2><p>Choose a line to explore</p></div></div>
                <div className="opening-list">{openings.map((opening) => <button key={opening.id} className={opening.id === openingId ? 'opening-choice chosen' : 'opening-choice'} onClick={() => setOpening(opening.id)}><span><strong>{opening.name}</strong><small>{opening.style}</small></span><span className="eco-badge">{opening.eco}</span></button>)}</div>
                <div className="rail-note"><span className="note-mark">i</span><span>Follow the line on the board, then try it in a game.</span></div>
              </>}
            </aside>

            <section className="board-column">
              {view === 'play' ? <div className="opponent-strip"><div className="opponent-avatar"><Crown size={17} /></div><div className="opponent-copy"><strong>Stockfish <span className="engine-badge">{currentLevel.label}</span></strong><span>{sideToMove}</span></div><div className="engine-pulse"><span /></div></div> : <div className="study-heading"><div><p className="eyebrow">{currentOpening.eco} · {currentOpening.style.toUpperCase()}</p><h2>{currentOpening.name}</h2></div><span className="study-step">{studyPly} <span>/ {currentLine.length}</span></span></div>}
              {view === 'play' && <div className={`mobile-move-summary${blunderWarning ? ' has-warning' : ''}`}><div className="mobile-summary-cell"><span>ENGINE BEST</span><strong>{bestMove}</strong><small>{bestMovePosition}</small></div><div className="mobile-summary-cell"><span>YOUR LAST MOVE</span><strong>{reviewedMove || '--'}</strong><small>{mobileMoveType}</small></div>{blunderWarning && <p className="mobile-blunder-notice">Blunder warning · review this move</p>}</div>}
              <div className="board-frame"><div className="eval-rail" aria-label="Position evaluation"><div className="eval-fill" style={{ height: `${evaluation === null ? 50 : Math.max(8, Math.min(92, 50 + evaluation * 12))}%` }} /><span className="eval-label">{scoreText}</span></div><div className="chessboard cg-wrap" role="grid" aria-label="Chess board">{boardPosition.board().flatMap((row, rowIndex) => row.map((piece, fileIndex) => {
                const square = `${'abcdefgh'[fileIndex]}${8 - rowIndex}` as Square
                const light = (rowIndex + fileIndex) % 2 === 0
                const isLast = lastMove?.includes(square) ?? false
                const isTarget = legalTargets.includes(square)
                const isSelected = selectedSquare === square
                return <button key={square} role="gridcell" aria-label={`${square}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`} className={`square ${light ? 'light' : 'dark'}${isLast ? ' last-move' : ''}${isSelected ? ' selected' : ''}${isTarget ? ' target' : ''}`} onClick={() => handleSquareClick(square)}>{piece && <span className={`chess-piece-icon ${piece.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[piece.type]}`} aria-hidden="true" />}{fileIndex === 0 && <span className="rank-label">{8 - rowIndex}</span>}{rowIndex === 7 && <span className="file-label">{'abcdefgh'[fileIndex]}</span>}</button>
              }))}</div></div>
              <div className="board-controls"><div className="turn-indicator"><span className={boardPosition.turn() === 'w' ? 'turn-piece white-turn' : 'turn-piece black-turn'}>{boardPosition.turn() === 'w' ? '♙' : '♟'}</span><span>{gameResult ?? sideToMove}</span>{boardPosition.isCheck() && <span className="check-tag">CHECK</span>}</div>{view === 'play' ? <div className="control-actions"><button className="icon-button" onClick={undoMove} title="Undo last turn" aria-label="Undo last turn"><Undo2 size={17} /></button><button className="new-game-button" onClick={resetGame}><RotateCcw size={15} /> New game</button></div> : <div className="study-controls"><button className="icon-button" onClick={() => showStudyPosition(Math.max(0, studyPly - 1))} title="Previous move" aria-label="Previous move"><ArrowLeft size={17} /></button><button className="icon-button" onClick={() => showStudyPosition(Math.min(currentLine.length, studyPly + 1))} title="Next move" aria-label="Next move"><ArrowRight size={17} /></button></div>}</div>
            </section>

            <aside className="right-rail">
              {view === 'play' ? <>
                <section className="analysis-panel"><div className="panel-heading"><div><p className="eyebrow">LIVE ANALYSIS</p><h2>Position insight</h2></div><span className="analysis-dot" /></div><div className="eval-summary"><span className="eval-number">{scoreText}</span><span className="eval-caption">evaluation<br />for White</span></div><div className="analysis-status"><span className="status-dot" />{engineStatus}</div><div className="best-line"><span className="best-line-label">BEST MOVE</span><strong className="best-move">{bestMove}</strong><span className="best-move-position">{bestMovePosition}</span><span className="best-line-label">CONTINUATION</span><span>{bestContinuation}</span></div></section>
                <section className={`coach-panel${blunderWarning ? ' blunder-warning' : ''}`}><div className="coach-heading"><div className="coach-icon"><Lightbulb size={16} /></div><div><p className="eyebrow">COACH'S NOTE</p><h3>Move review</h3></div></div><p className="coach-message">{feedback}</p><div className="review-options"><label className="setting-row"><span><strong>Blunder alerts</strong><small>Warn on major evaluation drops</small></span><input type="checkbox" checked={blunderWarnings} onChange={(event) => { blunderWarningsRef.current = event.currentTarget.checked; setBlunderWarnings(event.currentTarget.checked) }} /></label><label className="setting-row"><span><strong>Show move labels</strong><small>Hide move type feedback when off</small></span><input type="checkbox" checked={showMoveTypes} onChange={(event) => { showMoveTypesRef.current = event.currentTarget.checked; setShowMoveTypes(event.currentTarget.checked) }} /></label></div></section>
                <section className="moves-panel"><div className="moves-heading"><h3>Move history</h3><span>{moves.length ? `${Math.ceil(moves.length / 2)} turns` : 'New game'}</span></div><div className="move-list">{moves.length ? Array.from({ length: Math.ceil(moves.length / 2) }, (_, index) => <div className="move-row" key={index}><span className="move-number">{index + 1}.</span><span>{moves[index * 2]?.san}</span><span>{moves[index * 2 + 1]?.san ?? ''}</span></div>) : <p className="empty-moves">Your moves will appear here.</p>}</div></section>
              </> : <>
                <section className="analysis-panel opening-detail"><div className="panel-heading"><div><p className="eyebrow">THE IDEA</p><h2>{currentOpening.name}</h2></div><BookOpen size={18} className="detail-icon" /></div><p className="opening-description">{currentOpening.description}</p><div className="variation-switch" role="group" aria-label="Opening line"><button className={!openingVariation ? 'variation-active' : ''} onClick={() => chooseVariation(false)}>Main line</button><button className={openingVariation ? 'variation-active' : ''} onClick={() => chooseVariation(true)}>Variation</button></div><p className="variation-name">{openingVariation ? currentOpening.variationName : 'Classical development'}</p><div className="san-line">{currentLine.map((san, index) => <span className={index === studyPly - 1 ? 'san-current' : ''} key={`${san}-${index}`}>{index % 2 === 0 && <small>{Math.floor(index / 2) + 1}.</small>}{san}</span>)}</div><button className="train-button" onClick={trainOpening}><Swords size={16} /> Practice this line</button></section>
                <section className="coach-panel"><div className="coach-heading"><div className="coach-icon"><Lightbulb size={16} /></div><div><p className="eyebrow">REMEMBER</p><h3>One idea at a time</h3></div></div><p className="coach-message">{currentOpening.id === 'italian' ? 'Develop your kingside pieces and castle early. The bishop on c4 eyes the vulnerable f7 square.' : currentOpening.id === 'sicilian' ? 'Black challenges the center from the side. Look for active piece play rather than defending passively.' : 'The c-pawn offer is about central control, not a free pawn. Develop with purpose and keep the center flexible.'}</p></section>
              </>}
            </aside>
          </div>
        )}

        <footer className="app-footer"><span>ENDGAME<span className="brand-period">.</span> <span className="footer-divider">/</span> BUILT FOR THE NEXT MOVE</span><span>Engine analysis runs locally. <a href="/stockfish-LICENSE.txt">Stockfish license</a></span></footer>
      </main>
    </div>
  )
}

export default App
