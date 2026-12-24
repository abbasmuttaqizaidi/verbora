import { motion } from 'motion/react'
import {
  ArrowRight,
  AudioLines,
  BriefcaseBusiness,
  CalendarDays,
  MessagesSquare,
  Mic,
  Users,
} from 'lucide-react'
import { SMOOTH_EASE } from '../motion.config'
import type { ProgramItem } from '../motion.types'

interface ProgramRowProps {
  item: ProgramItem
  index: number
  converging: boolean
}

function renderIcon(icon: ProgramItem['icon'], featured?: boolean) {
  if (featured) return <AudioLines size={15} strokeWidth={2} />
  switch (icon) {
    case 'messages':
      return <MessagesSquare size={15} strokeWidth={1.9} />
    case 'briefcase':
      return <BriefcaseBusiness size={15} strokeWidth={1.9} />
    case 'mic':
      return <Mic size={15} strokeWidth={1.9} />
    case 'users':
      return <Users size={15} strokeWidth={1.9} />
    case 'calendar':
    default:
      return <CalendarDays size={15} strokeWidth={1.9} />
  }
}

export function ProgramRow({ item, index, converging }: ProgramRowProps) {
  return (
    <motion.div
      className={`vhm-program-row ${item.featured ? 'is-featured' : ''}`}
      initial={{ opacity: 0, x: item.featured ? 0 : -14, y: item.featured ? 14 : 6 }}
      animate={
        converging
          ? { opacity: 0, y: 0, scale: 0.94 }
          : { opacity: 1, x: 0, y: 0, scale: 1 }
      }
      transition={{
        duration: converging ? 0.36 : 0.42,
        delay: converging ? index * 0.025 : 0.12 + index * 0.11,
        ease: SMOOTH_EASE,
      }}
    >
      {item.featured && (
        <motion.span
          className="vhm-program-shimmer"
          initial={{ x: '-120%', opacity: 0 }}
          animate={{ x: '160%', opacity: [0, 0.5, 0] }}
          transition={{ duration: 1.05, delay: 0.95, ease: SMOOTH_EASE }}
          aria-hidden="true"
        />
      )}

      <span className="vhm-program-icon">{renderIcon(item.icon, item.featured)}</span>

      <span className="vhm-program-copy">
        <span className="vhm-program-name">{item.name}</span>
        {item.subtitle && <span className="vhm-program-sub">{item.subtitle}</span>}
      </span>

      <ArrowRight size={14} strokeWidth={2} className="vhm-program-arrow" />
    </motion.div>
  )
}
