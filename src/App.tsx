import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Chess, type Square } from 'chess.js'
import { Activity, ArrowLeft, ArrowRight, Bookmark, BookOpen, ChevronDown, CircleHelp, Crown, Download, Gauge, Lightbulb, Moon, RotateCcw, Sparkles, Sun, Swords, Undo2, Upload } from 'lucide-react'
import './assets/chessground-cburnett.css'
import './App.css'

type View = 'play' | 'openings' | 'gambits' | 'progress' | 'saved'
type Level = 'beginner' | 'club' | 'advanced'
type Theme = 'light' | 'dark'
type PlayerSide = 'w' | 'b'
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

type Gambit = {
  id: string
  name: string
  eco: string
  side: PlayerSide
  style: string
  line: string[]
  idea: string
  acceptance: string
}

const gambits: Gambit[] = [
  { id: 'kings-gambit', name: "King's Gambit", eco: 'C30', side: 'w', style: 'Attack', line: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4'], idea: 'Sacrifice the f-pawn to open lines against the king.', acceptance: 'When Black accepts, use rapid development and attack chances rather than recovering material.' },
  { id: 'queens-gambit', name: "Queen's Gambit", eco: 'D06', side: 'w', style: 'Positional', line: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3'], idea: 'Offer the c-pawn to gain central space and active development.', acceptance: 'The pawn is temporary. Accept only if you can complete development and hold the center.' },
  { id: 'evans-gambit', name: 'Evans Gambit', eco: 'C51', side: 'w', style: 'Open attack', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3'], idea: 'Sacrifice b4 to accelerate development and attack f7.', acceptance: 'Castle quickly and use open diagonals; do not delay the initiative for the extra pawn.' },
  { id: 'smith-morra', name: 'Smith-Morra Gambit', eco: 'B20', side: 'w', style: 'Counterattack', line: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3', 'Nxc3'], idea: 'Trade a central pawn for open lines and a lead in development.', acceptance: 'Keep development active and avoid exchanges that help Black simplify.' },
  { id: 'danish-gambit', name: 'Danish Gambit', eco: 'C21', side: 'w', style: 'Sacrificial', line: ['e4', 'e5', 'd4', 'exd4', 'c3', 'dxc3', 'Bc4', 'cxb2', 'Bxb2'], idea: 'Use two sacrificed pawns to unleash the bishops and queen.', acceptance: 'The attack is more important than pawns. Open lines before Black can consolidate.' },
  { id: 'gorin-gambit', name: 'Goring Gambit', eco: 'C44', side: 'w', style: 'Dynamic', line: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'c3'], idea: 'Offer a pawn in the center for fast development and open lines.', acceptance: 'Develop the knight and bishop quickly; central activity is the compensation.' },
  { id: 'blackmar-diemer', name: 'Blackmar-Diemer Gambit', eco: 'D00', side: 'w', style: 'Fast attack', line: ['d4', 'd5', 'e4', 'dxe4', 'Nc3', 'Nf6', 'f3'], idea: 'Sacrifice an early pawn to create an open e-file and active pieces.', acceptance: 'Push f3 to regain the pawn or open a route for the bishops and rook.' },
  { id: 'staunton-gambit', name: 'Staunton Gambit', eco: 'A82', side: 'w', style: 'Direct', line: ['d4', 'f5', 'e4', 'fxe4', 'Nc3', 'Nf6', 'Bg5'], idea: 'Challenge Black on the kingside and open the e-file.', acceptance: 'Gain a lead in development and prevent Black from repairing the central structure.' },
  { id: 'muzio-gambit', name: 'Muzio Gambit', eco: 'C37', side: 'w', style: 'Sacrificial', line: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'Bc4', 'g4', 'O-O'], idea: 'Develop with tempo while sacrificing pieces for a direct kingside attack.', acceptance: 'Do not collect material: open the e- and f-files and attack the king.' },
  { id: 'kieseritzky-gambit', name: 'Kieseritzky Gambit', eco: 'C39', side: 'w', style: 'Open attack', line: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4', 'g4', 'Ne5'], idea: 'Advance h-pawn and knights to challenge Black’s kingside pawns.', acceptance: 'Keep tempo and use the open h-file and f-file against castled pieces.' },
  { id: 'allgaier-gambit', name: 'Allgaier Gambit', eco: 'C39', side: 'w', style: 'Open attack', line: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4', 'g4', 'Ng5'], idea: 'Advance the knight directly toward f7 in a sharp race.', acceptance: 'Every tempo matters; seek checks and open lines before Black stabilizes.' },
  { id: 'rice-gambit', name: 'Rice Gambit', eco: 'C39', side: 'w', style: 'Extreme attack', line: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4', 'g4', 'Ne5', 'Nf6', 'Nxg4'], idea: 'Push the open attack as far as possible for a theoretical mating initiative.', acceptance: 'Only suitable for highly tactical positions; calculate checks rather than recovering material.' },
  { id: 'elephant-gambit', name: 'Elephant Gambit', eco: 'C40', side: 'b', style: 'Counterattack', line: ['e4', 'e5', 'Nf3', 'd5', 'exd5', 'Bd6'], idea: 'Immediately strike e4 and challenge the center without a classical pawn structure.', acceptance: 'Recapture only while retaining development; watch d4 and e5 as central breakpoints.' },
  { id: 'latvian-gambit', name: 'Latvian Gambit', eco: 'C40', side: 'b', style: 'Tactical', line: ['e4', 'e5', 'Nf3', 'f5', 'Nxe5', 'Qf6', 'd4', 'd6', 'Nc4', 'fxe4'], idea: 'Sacrifice a kingside pawn for an immediate initiative and open lines.', acceptance: 'Against 2...f5, return to development and avoid greedy pawn captures.' },
  { id: 'halloween-gambit', name: 'Halloween Gambit', eco: 'C47', side: 'w', style: 'Surprise attack', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'Nxe5', 'Nxe5', 'd4'], idea: 'Sacrifice a knight for central pawns and lasting attacking activity.', acceptance: 'Use d4 and open e/f-lines; do not try to retain the knight.' },
  { id: 'scotch-gambit', name: 'Scotch Gambit', eco: 'C44', side: 'w', style: 'Open game', line: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Bc4', 'Bb4+', 'c3'], idea: 'Develop quickly and recover the d-pawn through open central lines.', acceptance: 'Coordinate the bishop and queen; avoid exchanges that reduce the initiative.' },
  { id: 'italian-gambit', name: 'Italian Gambit', eco: 'C54', side: 'w', style: 'Rapid development', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd4', 'exd4', 'c3'], idea: 'Use the Italian setup to open the center and attack d4/f7 quickly.', acceptance: 'Develop the queen and knights first; the pawn is an investment in tempo.' },
  { id: 'fried-liver', name: 'Fried Liver Attack', eco: 'C57', side: 'w', style: 'Tactical', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7'], idea: 'Sacrifice the knight on f7 to expose the king and win tempi.', acceptance: 'Force king moves and coordinate the attack; do not retreat just for material.' },
  { id: 'traxler', name: 'Traxler Counter-Gambit', eco: 'C57', side: 'b', style: 'Counterattack', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'Bc5', 'Nxf7', 'Bxf2+'], idea: 'Ignore f7 and attack the white king through the dark-square complex.', acceptance: 'The defender must calculate: return the king to safety instead of grabbing pawns.' },
  { id: 'blumenfeld-gambit', name: 'Blumenfeld Gambit', eco: 'E10', side: 'b', style: 'Queenside', line: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'c5', 'd5', 'b5'], idea: 'Offer a queenside pawn for lasting central and queenside pressure.', acceptance: 'Meet the flank sacrifice with development and do not become passive in the center.' },
  { id: 'donner-gambit', name: 'Donner Gambit', eco: 'D31', side: 'w', style: 'Counterplay', line: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Bb4', 'e3', 'b6', 'Ne2', 'Ba6'], idea: 'Gain a rapid lead in development by accepting a tactical queenside concession.', acceptance: 'Use open e- and c-lines before Black’s bishop becomes fully active.' },
  { id: 'tasmanian-gambit', name: 'Tasmanian Gambit', eco: 'A45', side: 'b', style: 'Unusual', line: ['d4', 'Nf6', 'e4', 'Nxe4', 'Nc3', 'Nxc3', 'bxc3'], idea: 'Use a temporary knight exchange to disturb ordinary Queen pawn structures.', acceptance: 'Accept only with accurate tactical calculation and quick development.' },
  { id: 'lisitsin-gambit', name: 'Lisitsin Gambit', eco: 'A45', side: 'w', style: 'Central attack', line: ['d4', 'Nf6', 'Nf3', 'e6', 'Bg5', 'c5', 'e4'], idea: 'Push e4 and gain an early central initiative in a London-type structure.', acceptance: 'Support d4/e4 and keep the king safe; do not defend by passive pawn moves.' },
  { id: 'carr-gambit', name: 'Carr Gambit', eco: 'C50', side: 'w', style: 'Surprise', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'h6', 'd4', 'exd4', 'O-O'], idea: 'Unbalance a conventional Italian position and open the center early.', acceptance: 'Castle fast and attack f7 or d4 before the extra pawn matters.' },
  { id: 'bergen-gambit', name: 'Bergen Gambit', eco: 'C50', side: 'w', style: 'Sharp', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Be7', 'd4', 'exd4', 'c3'], idea: 'Open c/d files with a temporary pawn sacrifice in the Italian structure.', acceptance: 'Develop and use central control rather than trying to force recovery.' },
  { id: 'noah-ark-gambit', name: "Noah's Ark Gambit", eco: 'C50', side: 'b', style: 'Central trap', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Nxe4'], idea: 'Use the Ruy Lopez sequence to trap or attack overextended white pieces.', acceptance: 'If ...Nxe4 comes, count checks and recapture accurately rather than material grabbing.' },
  { id: 'wing-gambit-sicilian', name: 'Wing Gambit (Sicilian)', eco: 'B20', side: 'w', style: 'Queenside', line: ['e4', 'c5', 'b4', 'cxb4', 'a3', 'd5', 'exd5', 'Qxd5', 'Nf3'], idea: 'Offer b4 to open the a/b-files and avoid Black’s theoretical structures.', acceptance: 'Develop quickly and use the half-open files; do not expect to keep b-pawns.' },
  { id: 'wing-gambit-french', name: 'Wing Gambit (French)', eco: 'C00', side: 'w', style: 'Kingside', line: ['e4', 'e6', 'Nf3', 'd5', 'e5', 'c5', 'b4', 'cxb4', 'a3'], idea: 'Challenge a locked French center with queenside space and tempo.', acceptance: 'Trade pawns only for active pieces and open the c/a-files.' },
  { id: 'mcdonnell-gambit', name: 'McDonnell Gambit', eco: 'C44', side: 'w', style: 'Open attack', line: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4'], idea: 'Pressure Black’s central knight and claim open lines after the pawn exchange.', acceptance: 'The knight move is a positional gambit: keep pressure rather than defending d4.' },
  { id: 'portuguese-gambit', name: 'Portuguese Gambit', eco: 'C46', side: 'w', style: 'Dynamic', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'Nxe5'], idea: 'Challenge a closed Ruy Lopez center with a temporary e-pawn capture.', acceptance: 'Recalculate tactical captures and use open lines around the king.' },
  { id: 'tenner-gambit', name: 'Tenner Gambit', eco: 'C47', side: 'b', style: 'Counterplay', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6', 'd4', 'exd4', 'Nd5'], idea: 'Offer central exchanges to create a surprising knight attack.', acceptance: 'Find forcing moves and avoid overdefending loose central pieces.' },
  { id: 'cochrane-gambit', name: 'Cochrane Gambit', eco: 'C42', side: 'w', style: 'Tactical', line: ['e4', 'e5', 'Nf3', 'Nf6', 'Nxe5', 'd6', 'Nxf7'], idea: 'Sacrifice a knight for tempo and king exposure against the Petroff.', acceptance: 'Use direct checks and open f/d-lines; Black may have the extra piece later.' },
  { id: 'nakhmanson-gambit', name: 'Nakhmanson Gambit', eco: 'C42', side: 'w', style: 'Sacrificial', line: ['e4', 'e5', 'Nf3', 'Nf6', 'd4', 'exd4', 'O-O', 'Nxe4', 'Re1', 'd5', 'Nc3'], idea: 'Sacrifice material for piece activity and a direct attack in the Petroff.', acceptance: 'Continue developing while keeping the king protected and the e-file open.' },
  { id: 'fajbergen-gambit', name: 'Fajbergen Gambit', eco: 'C50', side: 'w', style: 'Dynamic', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4', 'Nxe5', 'Qg5'], idea: 'Attack Black’s rapid knight maneuvers and expose tactical weaknesses.', acceptance: 'Calculate Queen checks and avoid losing the initiative to an exchange.' },
  { id: 'marshall-gambit', name: 'Marshall Gambit', eco: 'C89', side: 'b', style: 'Dynamic', line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd5'], idea: 'Sacrifice central pawns for open pieces and lasting attacking chances.', acceptance: 'Defend the long diagonal and c8-h3 line accurately; do not countergrabbingly.' },
  { id: 'urusov-gambit', name: 'Urusov Gambit', eco: 'C24', side: 'w', style: 'Open attack', line: ['e4', 'e5', 'Bc4', 'Nf6', 'd4', 'exd4', 'Nf3'], idea: 'Open the center immediately in a Bishop’s Opening structure.', acceptance: 'Develop the knight and queen and attack f7 before Black consolidates.' },
  { id: 'bishop-gambit', name: 'Bishop Gambit', eco: 'C33', side: 'w', style: 'Kingside', line: ['e4', 'e5', 'f4', 'exf4', 'Bc4'], idea: 'Develop the bishop instead of the knight while opening the f-file.', acceptance: 'Coordinate g3 and d4 ideas; the bishop actively restrains Black’s king.' },
  { id: 'ponziani-gambit', name: 'Ponziani Gambit', eco: 'C44', side: 'w', style: 'Central', line: ['e4', 'e5', 'Nf3', 'Nc6', 'c3', 'd5', 'Qa4'], idea: 'Use c3 and Qa4 to attack d5 and disturb the Black pawn center.', acceptance: 'Do not overextend the d-pawn; maintain central and diagonal pressure.' },
  { id: 'norwegian-gambit', name: 'Norwegian Gambit', eco: 'C21', side: 'w', style: 'Counterattack', line: ['e4', 'e5', 'd4', 'exd4', 'c3', 'dxc3', 'Nxc3'], idea: 'Accept a sacrifice for fast development and open f/d/c-lines.', acceptance: 'Move the knights and bishops with tempo; the pawns are not the objective.' },
  { id: 'halasz-gambit', name: 'Halasz Gambit', eco: 'C30', side: 'w', style: 'Central', line: ['e4', 'e5', 'f4', 'd5', 'exd5', 'e4'], idea: 'Challenge the King’s Gambit structure with an immediate central break.', acceptance: 'Keep central tension and use open e/f-lines instead of collecting pawns.' },
  { id: 'calabrese-countergambit', name: 'Calabrese Counter-Gambit', eco: 'C23', side: 'b', style: 'Counterattack', line: ['e4', 'e5', 'Bc4', 'f5', 'd3', 'Nf6', 'Nc3', 'Nc6'], idea: 'Attack the white Bishop opening by striking e4 with f-pawn play.', acceptance: 'The defender should improve development and use d4 or central breaks.' },
  { id: 'icelandic-gambit', name: 'Icelandic Gambit', eco: 'B21', side: 'b', style: 'Tactical', line: ['e4', 'd5', 'exd5', 'Nf6', 'd4', 'Nxd5', 'c4', 'Nb4'], idea: 'Sacrifice a piece or pawn to create tactical pressure around d2/c7.', acceptance: 'Recapture carefully and defend d2/e2 rather than chasing the gambit pawn.' },
  { id: 'scandinavian-gambit', name: 'Scandinavian Gambit', eco: 'B01', side: 'b', style: 'Central', line: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6', 'Nf3', 'Bg4'], idea: 'Use piece development and ...Bg4 to challenge the knight and c-pawn.', acceptance: 'Develop with tempo and delay king safety only while Black’s Queen remains exposed.' },
  { id: 'englund-gambit', name: 'Englund Gambit', eco: 'A40', side: 'b', style: 'Trapping', line: ['d4', 'e5', 'dxe5', 'Nc6', 'Nf3', 'Qe7', 'Bf4', 'Nb4'], idea: 'Challenge d4 immediately and aim for quick queenside activity.', acceptance: 'Accept development challenges calmly: recapture, attack loose pieces, and stay alert to tactical drops.' },
  { id: 'budapest-gambit', name: 'Budapest Gambit', eco: 'A51', side: 'b', style: 'Counterattack', line: ['d4', 'Nf6', 'c4', 'e5', 'dxe5', 'Ng4', 'Bf4', 'Nc6', 'Nf3'], idea: 'Offer a pawn to activate the king knight and create tactical play.', acceptance: 'Keep the initiative with ...Nc6 and ...Nb4 ideas; do not trade all attacking pieces.' },
  { id: 'benko-gambit', name: 'Benko (Volga) Gambit', eco: 'A57', side: 'b', style: 'Structural', line: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'bxa6'], idea: 'Give a flank pawn for open a/b-files and lasting pressure.', acceptance: 'Let the queenside pawns and rooks work. Returning the pawn is fine if the initiative disappears.' },
  { id: 'albin-countergambit', name: 'Albin Counter-Gambit', eco: 'D08', side: 'b', style: 'Counterattack', line: ['d4', 'd5', 'c4', 'e5', 'dxe5', 'd4', 'Nf3', 'Nc6'], idea: 'Counter the Queen pawn by offering the d-pawn and central activity.', acceptance: 'Use ...d4 to gain the bishop pair and fast development instead of protecting every pawn.' },
  { id: 'from-gambit', name: 'From Gambit', eco: 'A02', side: 'b', style: 'Kingside attack', line: ['f4', 'e5', 'dxe5', 'd6', 'exd6', 'Bxd6', 'Nf3', 'g5'], idea: 'Confront the Bird Opening and open the dark squares.', acceptance: 'Attack the kingside only with development first; avoid overextending before castling.' },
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

function createSafeChess(fen?: string) {
  try {
    return fen ? new Chess(fen) : new Chess()
  } catch {
    return new Chess()
  }
}

function gambitNameFromHistory(history: string[]) {
  if (history.length < 3) return null
  const matches = gambits
    .filter((gambit) => {
      const line = gambit.line
      const comparedLength = Math.min(history.length, line.length)
      if (comparedLength < 3) return false
      let matchingMoves = 0
      for (let index = 0; index < comparedLength; index += 1) {
        if (history[index] === line[index]) matchingMoves += 1
        else break
      }
      return matchingMoves >= 3
    })
    .sort((a, b) => b.line.length - a.line.length)
  return matches[0] ?? null
}

function findAdaptiveGambit(history: string[], nextSan?: string) {
  return gambits
    .filter((gambit) => {
      if (history.length >= gambit.line.length) return false
      for (let index = 0; index < history.length; index += 1) {
        if (history[index] !== gambit.line[index]) return false
      }
      return !nextSan || gambit.line[history.length] === nextSan
    })
    .sort((a, b) => b.line.length - a.line.length)[0] ?? null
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
  const game = createSafeChess(fen)
  const formatted: string[] = []
  for (const uciMove of line.split(' ').slice(0, 5)) {
    if (!/^([a-h][1-8]){2}[qrbn]?$/i.test(uciMove)) break
    try {
      const move = game.move({ from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] ?? 'q' })
      if (!move) break
      formatted.push(move.san)
    } catch {
      break
    }
  }
  return formatted.join(' ')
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
  const [gambitId, setGambitId] = useState(gambits[0].id)
  const [gambitPractice, setGambitPractice] = useState(true)
  const [playerSide, setPlayerSide] = useState<PlayerSide>('w')
  const playerSideRef = useRef<PlayerSide>('w')
  const gambitIdRef = useRef(gambits[0].id)
  const gambitPracticeRef = useRef(true)

  const currentOpening = openings.find((opening) => opening.id === openingId) ?? openings[0]
  const currentGambit = gambits.find((gambit) => gambit.id === gambitId) ?? gambits[0]
  const boardPosition = createSafeChess(fen)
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
    playerSideRef.current = playerSide
  }, [playerSide])

  useEffect(() => {
    gambitIdRef.current = gambitId
  }, [gambitId])

  useEffect(() => {
    gambitPracticeRef.current = gambitPractice
  }, [gambitPractice])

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
        if (gameRef.current.turn() !== (playerSideRef.current === 'w' ? 'b' : 'w')) return
        let move = null
        const uciMove = line.split(' ')[1]
        if (!uciMove || uciMove === '(none)') return
        const historyBeforeMove = gameRef.current.history()
        try {
          move = gameRef.current.move({ from: uciMove.slice(0, 2), to: uciMove.slice(2, 4), promotion: uciMove[4] ?? 'q' })
        } catch {
          move = null
        }
        if (!move) return
        if (gambitPracticeRef.current) {
          const adaptiveGambit = findAdaptiveGambit(historyBeforeMove, move.san)
          if (adaptiveGambit) {
            setGambitId(adaptiveGambit.id)
            gambitIdRef.current = adaptiveGambit.id
            setFeedback(`${adaptiveGambit.name}: ${adaptiveGambit.line.join(' ')}`)
          } else {
            const detectedGambit = gambitNameFromHistory(gameRef.current.history())
            if (detectedGambit) setFeedback(`${detectedGambit.name}: ${detectedGambit.line.join(' ')}`)
          }
        }
        gradeLastMove()
        setBestLine('Waiting for position')
        setBestMoveUci('')
        setFen(gameRef.current.fen())
        setMoves(gameRef.current.history({ verbose: true }))
        setLastMove([move.from, move.to])
        saveCurrentGame(undefined, false)
        setEngineStatus('Engine ready')
        const detectedGambit = gambitNameFromHistory(gameRef.current.history())
        if (detectedGambit) setFeedback(`${detectedGambit.name}: ${detectedGambit.line.join(' ')}. ${detectedGambit.idea}`)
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
    const search = { fen: createSafeChess(fen).fen(), skill: currentLevel.skill, depth: currentLevel.depth }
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
    const game = createSafeChess(fen)
    if (game.turn() !== playerSideRef.current || game.isGameOver()) return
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
    if (gambitPracticeRef.current) {
      const detectedGambit = gambitNameFromHistory(game.history())
      if (detectedGambit) {
        setGambitId(detectedGambit.id)
        gambitIdRef.current = detectedGambit.id
        setFeedback(`${detectedGambit.name}: ${detectedGambit.line.join(' ')}. ${detectedGambit.idea}`)
      }
    }
  }

  function handleSquareClick(square: Square) {
    const game = createSafeChess(fen)
    if (view !== 'play' || game.turn() !== playerSideRef.current || game.isGameOver()) return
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
    setGambitPractice(true)
    gambitPracticeRef.current = true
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
    if (workerRef.current && searchBusyRef.current) {
      stopRequestedRef.current = true
      workerRef.current.postMessage('stop')
    }
    game.undo()
    while (game.history().length > 0 && game.turn() !== playerSideRef.current) {
      game.undo()
    }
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

  function startGambitPractice(gambit: Gambit, side: PlayerSide) {
    const game = new Chess()
    gameRef.current = game
    setCurrentGameId(createGameId())
    setGambitId(gambit.id)
    gambitIdRef.current = gambit.id
    setPlayerSide(side)
    playerSideRef.current = side
    setGambitPractice(true)
    gambitPracticeRef.current = true
    setFen(game.fen())
    setMoves([])
    setLastMove(null)
    setEvaluation(null)
    setBlunderWarning(false)
    reviewedMoveRef.current = ''
    moveGradeRef.current = null
    setReviewedMove('')
    setMoveGrade(null)
    setView('play')
    setFeedback(`Adaptive gambit play: you play ${side === 'w' ? 'White' : 'Black'}; Stockfish plays normally and identifies gambits from the live position. Reference: ${gambit.name} — ${gambit.line.join(' ')}`)
  }

  function setOpening(id: string) {
    const game = new Chess()
    gameRef.current = game
    setOpeningId(id)
    setOpeningVariation(false)
    setStudyPly(0)
    setGambitPractice(true)
    gambitPracticeRef.current = true
    setPlayerSide('w')
    playerSideRef.current = 'w'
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
    setGambitPractice(true)
    gambitPracticeRef.current = true
    setPlayerSide('w')
    playerSideRef.current = 'w'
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
  const sideToMove = boardPosition.turn() === 'w'
    ? playerSide === 'w' ? 'White to move · Your turn' : 'White to move · Stockfish'
    : playerSide === 'b' ? 'Black to move · Your turn' : 'Black to move · Stockfish'
  const mobileMoveType = showMoveTypes ? moveGrade ?? (reviewedMove ? 'Review pending' : 'No move yet') : 'Move type hidden'
  const gameResult = boardPosition.isCheckmate()
    ? boardPosition.turn() === 'w' ? 'Checkmate. Engine wins.' : 'Checkmate. You win!'
    : boardPosition.isDraw() ? 'Draw game' : null

  return (
    <div className="app-shell" data-theme={theme}>
      <header className="topbar">
        <a className="brand" href="#home" onClick={(event) => event.preventDefault()} aria-label="Endgame home"><span className="brand-mark"><Crown size={18} strokeWidth={2.2} /></span><span>ENDGAME<span className="brand-period">.</span></span></a>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={view === 'play' ? 'nav-item active' : 'nav-item'} onClick={() => { setGambitPractice(true); gambitPracticeRef.current = true; setPlayerSide('w'); playerSideRef.current = 'w'; setView('play') }}><Swords size={16} /> Play</button>
          <button className={view === 'openings' ? 'nav-item active' : 'nav-item'} onClick={() => setView('openings')}><BookOpen size={16} /> Openings</button>
          <button className={view === 'gambits' ? 'nav-item active' : 'nav-item'} onClick={() => setView('gambits')}><Sparkles size={16} /> Gambits</button>
          <button className={view === 'saved' ? 'nav-item saved-nav active' : 'nav-item saved-nav'} aria-label="Saved games" title="Saved games" onClick={() => setView('saved')}><Bookmark size={16} /> Saved</button>
          <button className={view === 'progress' ? 'nav-item active' : 'nav-item'} onClick={() => setView('progress')}><Activity size={16} /> Progress</button>
        </nav>
        <div className="profile-chip"><button className="theme-toggle" title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'} aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'} onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}</button><span className="profile-dot">H</span><span className="profile-name">Learner</span><ChevronDown size={14} /></div>
      </header>

      <main className="workspace">
        <section className="page-heading"><div><p className="eyebrow">YOUR TRAINING ROOM <span className="eyebrow-line" /></p><h1>{view === 'play' ? 'Play & improve' : view === 'openings' ? 'Opening library' : view === 'gambits' ? 'Gambit training' : view === 'saved' ? 'Saved games' : 'Your progress'}</h1><p className="page-subtitle">{view === 'play' ? 'Every move is a chance to learn something.' : view === 'openings' ? 'Build a repertoire, one idea at a time.' : view === 'gambits' ? 'Learn tactical ideas, sacrifices, and practical responses.' : view === 'saved' ? 'Pick up where you left off.' : 'Small, consistent gains make a stronger player.'}</p></div><button className="help-button" title="Training guide" aria-label="Training guide"><CircleHelp size={18} /></button></section>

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
                {view === 'gambits'
                  ? <div className="opening-list gambit-list">{gambits.map((gambit) => <button key={gambit.id} className={gambit.id === gambitId ? 'opening-choice chosen' : 'opening-choice'} onClick={() => setGambitId(gambit.id)}><span><strong>{gambit.name}</strong><small>{gambit.style} · {gambit.side === 'w' ? 'White' : 'Black'}</small></span><span className="eco-badge">{gambit.eco}</span></button>)}</div>
                  : <div className="opening-list">{openings.map((opening) => <button key={opening.id} className={opening.id === openingId ? 'opening-choice chosen' : 'opening-choice'} onClick={() => setOpening(opening.id)}><span><strong>{opening.name}</strong><small>{opening.style}</small></span><span className="eco-badge">{opening.eco}</span></button>)}</div>}
                <div className="rail-note"><span className="note-mark">i</span><span>Follow the line on the board, then try it in a game.</span></div>
              </>}
            </aside>

            <section className="board-column">
              {view === 'play' ? <div className="opponent-strip"><div className="opponent-avatar"><Crown size={17} /></div><div className="opponent-copy"><strong>{gambitPractice ? 'Gambit opponent' : 'Stockfish'} <span className="engine-badge">{gambitPractice ? (playerSide === 'w' ? 'Play Black' : 'Play White') : currentLevel.label}</span></strong><span>{gambitPractice ? `${currentGambit.name} · ${sideToMove}` : sideToMove}</span></div><div className="engine-pulse"><span /></div></div> : <div className="study-heading"><div><p className="eyebrow">{view === 'gambits' ? `${currentGambit.eco} · ${currentGambit.style.toUpperCase()}` : `${currentOpening.eco} · ${currentOpening.style.toUpperCase()}`}</p><h2>{view === 'gambits' ? currentGambit.name : currentOpening.name}</h2></div>{view === 'gambits' ? <span className="study-step">Gambit</span> : <span className="study-step">{studyPly} <span>/ {currentLine.length}</span></span>}</div>}
              {view === 'play' && <div className={`mobile-move-summary${blunderWarning ? ' has-warning' : ''}`}><div className="mobile-summary-cell"><span>ENGINE BEST</span><strong>{bestMove}</strong><small>{bestMovePosition}</small></div><div className="mobile-summary-cell"><span>YOUR LAST MOVE</span><strong>{reviewedMove || '--'}</strong><small>{mobileMoveType}</small></div>{blunderWarning && <p className="mobile-blunder-notice">Blunder warning · review this move</p>}</div>}
              <div className="board-frame"><div className="eval-rail" aria-label="Position evaluation"><div className="eval-fill" style={{ height: `${evaluation === null ? 50 : Math.max(8, Math.min(92, 50 + evaluation * 12))}%` }} /><span className="eval-label">{scoreText}</span></div><div className="chessboard cg-wrap" role="grid" aria-label="Chess board">{boardPosition.board().flatMap((row, rowIndex) => row.map((piece, fileIndex) => {
                const square = `${'abcdefgh'[fileIndex]}${8 - rowIndex}` as Square
                const light = (rowIndex + fileIndex) % 2 === 0
                const isLast = lastMove?.includes(square) ?? false
                const isTarget = legalTargets.includes(square)
                const isSelected = selectedSquare === square
                return <button key={square} role="gridcell" aria-label={`${square}${piece ? ` ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}` : ''}`} className={`square ${light ? 'light' : 'dark'}${isLast ? ' last-move' : ''}${isSelected ? ' selected' : ''}${isTarget ? ' target' : ''}`} onClick={() => handleSquareClick(square)}>{piece && <span className={`chess-piece-icon ${piece.color === 'w' ? 'white' : 'black'} ${PIECE_NAMES[piece.type]}`} aria-hidden="true" />}{fileIndex === 0 && <span className="rank-label">{8 - rowIndex}</span>}{rowIndex === 7 && <span className="file-label">{'abcdefgh'[fileIndex]}</span>}</button>
              }))}</div></div>
              <div className="board-controls"><div className="turn-indicator"><span className={boardPosition.turn() === 'w' ? 'turn-piece white-turn' : 'turn-piece black-turn'}>{boardPosition.turn() === 'w' ? '♙' : '♟'}</span><span>{gameResult ?? sideToMove}</span>{boardPosition.isCheck() && <span className="check-tag">CHECK</span>}</div>{view === 'play' ? <div className="control-actions"><button className="icon-button" onClick={undoMove} title="Undo multiple turns" aria-label="Undo one turn"><Undo2 size={17} /></button><button className="new-game-button" onClick={resetGame}><RotateCcw size={15} /> New game</button></div> : view === 'gambits' ? <div className="study-controls"><button className="new-game-button" onClick={() => startGambitPractice(currentGambit, 'w')}><Swords size={15} /> Play as White</button><button className="new-game-button" onClick={() => startGambitPractice(currentGambit, 'b')}><Swords size={15} /> Play as Black</button></div> : <div className="study-controls"><button className="icon-button" onClick={() => showStudyPosition(Math.max(0, studyPly - 1))} title="Previous move" aria-label="Previous move"><ArrowLeft size={17} /></button><button className="icon-button" onClick={() => showStudyPosition(Math.min(currentLine.length, studyPly + 1))} title="Next move" aria-label="Next move"><ArrowRight size={17} /></button></div>}</div>
            </section>

            <aside className="right-rail">
              {view === 'play' ? <>
                <section className="analysis-panel"><div className="panel-heading"><div><p className="eyebrow">LIVE ANALYSIS</p><h2>Position insight</h2></div><span className="analysis-dot" /></div><div className="eval-summary"><span className="eval-number">{scoreText}</span><span className="eval-caption">evaluation<br />for White</span></div><div className="analysis-status"><span className="status-dot" />{engineStatus}</div><div className="best-line"><span className="best-line-label">BEST MOVE</span><strong className="best-move">{bestMove}</strong><span className="best-move-position">{bestMovePosition}</span><span className="best-line-label">CONTINUATION</span><span>{bestContinuation}</span></div></section>
                <section className={`coach-panel${blunderWarning ? ' blunder-warning' : ''}`}><div className="coach-heading"><div className="coach-icon"><Lightbulb size={16} /></div><div><p className="eyebrow">COACH'S NOTE</p><h3>Move review</h3></div></div><p className="coach-message">{feedback}</p><div className="review-options"><label className="setting-row"><span><strong>Blunder alerts</strong><small>Warn on major evaluation drops</small></span><input type="checkbox" checked={blunderWarnings} onChange={(event) => { blunderWarningsRef.current = event.currentTarget.checked; setBlunderWarnings(event.currentTarget.checked) }} /></label><label className="setting-row"><span><strong>Show move labels</strong><small>Hide move type feedback when off</small></span><input type="checkbox" checked={showMoveTypes} onChange={(event) => { showMoveTypesRef.current = event.currentTarget.checked; setShowMoveTypes(event.currentTarget.checked) }} /></label></div></section>
                <section className="moves-panel"><div className="moves-heading"><h3>Move history</h3><span>{moves.length ? `${Math.ceil(moves.length / 2)} turns` : 'New game'}</span></div><div className="move-list">{moves.length ? Array.from({ length: Math.ceil(moves.length / 2) }, (_, index) => <div className="move-row" key={index}><span className="move-number">{index + 1}.</span><span>{moves[index * 2]?.san}</span><span>{moves[index * 2 + 1]?.san ?? ''}</span></div>) : <p className="empty-moves">Your moves will appear here.</p>}</div></section>
              </> : <>
                {view === 'gambits'
                  ? <>
                    <section className="analysis-panel opening-detail gambit-detail"><div className="panel-heading"><div><p className="eyebrow">THE IDEA</p><h2>{currentGambit.name}</h2></div><Sparkles size={18} className="detail-icon" /></div><p className="opening-description">{currentGambit.idea}</p><p className="variation-name">Gambit side: {currentGambit.side === 'w' ? 'White' : 'Black'} · {currentGambit.eco}</p><div className="san-line">{currentGambit.line.map((san, index) => <span key={`${san}-${index}`}>{index % 2 === 0 && <small>{Math.floor(index / 2) + 1}.</small>}{san}</span>)}</div><div className="gambit-side-select" role="group" aria-label="Your side"><button className="variation-active" onClick={() => startGambitPractice(currentGambit, 'w')}>Adaptive play as White</button><button className="variation-active" onClick={() => startGambitPractice(currentGambit, 'b')}>Adaptive play as Black</button></div></section>
                    <section className="coach-panel"><div className="coach-heading"><div className="coach-icon"><Lightbulb size={16} /></div><div><p className="eyebrow">WHEN IT IS ACCEPTED</p><h3>Know the compensation</h3></div></div><p className="coach-message">{currentGambit.acceptance}</p></section>
                  </>
                  : <>
                    <section className="analysis-panel opening-detail"><div className="panel-heading"><div><p className="eyebrow">THE IDEA</p><h2>{currentOpening.name}</h2></div><BookOpen size={18} className="detail-icon" /></div><p className="opening-description">{currentOpening.description}</p><div className="variation-switch" role="group" aria-label="Opening line"><button className={!openingVariation ? 'variation-active' : ''} onClick={() => chooseVariation(false)}>Main line</button><button className={openingVariation ? 'variation-active' : ''} onClick={() => chooseVariation(true)}>Variation</button></div><p className="variation-name">{openingVariation ? currentOpening.variationName : 'Classical development'}</p><div className="san-line">{currentLine.map((san, index) => <span className={index === studyPly - 1 ? 'san-current' : ''} key={`${san}-${index}`}>{index % 2 === 0 && <small>{Math.floor(index / 2) + 1}.</small>}{san}</span>)}</div><button className="train-button" onClick={trainOpening}><Swords size={16} /> Practice this line</button></section>
                    <section className="coach-panel"><div className="coach-heading"><div className="coach-icon"><Lightbulb size={16} /></div><div><p className="eyebrow">REMEMBER</p><h3>One idea at a time</h3></div></div><p className="coach-message">{currentOpening.id === 'italian' ? 'Develop your kingside pieces and castle early. The bishop on c4 eyes the vulnerable f7 square.' : currentOpening.id === 'sicilian' ? 'Black challenges the center from the side. Look for active piece play rather than defending passively.' : 'The c-pawn offer is about central control, not a free pawn. Develop with purpose and keep the center flexible.'}</p></section>
                  </>}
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
