import clsx from 'clsx'
import {
  Server,
  Network,
  KeyRound,
  HardDrive,
  Cpu,
  MemoryStick,
  Globe,
  Shield,
  User,
  Tag,
  Zap,
  Database,
  Link,
  Wifi,
  Cloud,
  FolderOpen,
  MapPin,
  Hash,
  CheckCircle2,
  XCircle,
  Terminal,
} from 'lucide-react'
import { Badge } from './Badge'

// ── INI Parser ────────────────────────────────────────────────────────────────

export type IniData = Record<string, Record<string, string>>

export function parseIni(text: string): IniData {
  const result: IniData = {}
  let currentSection = '__root__'

  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith(';') || line.startsWith('#')) continue

    const sectionMatch = line.match(/^\[(.+)\]$/)
    if (sectionMatch) {
      currentSection = sectionMatch[1].toUpperCase()
      result[currentSection] = {}
      continue
    }

    const eqIdx = line.indexOf('=')
    if (eqIdx === -1) continue
    const key = line.slice(0, eqIdx).trim()
    const value = line.slice(eqIdx + 1).trim()
    if (!result[currentSection]) result[currentSection] = {}
    result[currentSection][key] = value
  }

  return result
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function Row({
  icon,
  label,
  value,
  mono,
  secret,
  dim,
}: {
  icon?: React.ReactNode
  label: string
  value?: string
  mono?: boolean
  secret?: boolean
  dim?: boolean
}) {
  const display = secret && value ? value.slice(0, 6) + '••••••••••••' : value
  return (
    <div className="flex items-start gap-2 py-1.5">
      {icon && <span className="text-gray-600 mt-0.5 shrink-0 w-4">{icon}</span>}
      <span className="text-xs text-gray-500 shrink-0 w-28">{label}</span>
      <span
        className={clsx(
          'text-xs break-all',
          mono && 'font-mono',
          dim ? 'text-gray-600' : 'text-gray-200',
          secret && 'text-yellow-400/80'
        )}
      >
        {display || <span className="text-gray-700">—</span>}
      </span>
    </div>
  )
}

function SectionCard({
  title,
  icon,
  color,
  children,
  badge,
}: {
  title: string
  icon: React.ReactNode
  color: string
  children: React.ReactNode
  badge?: React.ReactNode
}) {
  return (
    <div className="bg-surface-1 border border-border rounded-xl overflow-hidden">
      <div className={clsx('flex items-center gap-3 px-4 py-3 border-b border-border', color)}>
        <div className="w-7 h-7 rounded-lg bg-black/20 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <span className="text-sm font-semibold text-white">{title}</span>
        {badge && <div className="ml-auto">{badge}</div>}
      </div>
      <div className="px-4 py-3 divide-y divide-border/40">{children}</div>
    </div>
  )
}

// ── Section renderers ─────────────────────────────────────────────────────────

function VmSection({ s }: { s: Record<string, string> }) {
  const cpu = s['cpu'] ?? s['cpus']
  const ram = s['ram_gb'] ?? s['ram']
  const disk = s['disk_gb'] ?? s['disk']
  const count = parseInt(s['vm_count'] ?? s['count'] ?? '1', 10)
  const preemptible = s['preemptible']?.toLowerCase() === 'true'

  return (
    <SectionCard
      title="Virtual Machine"
      icon={<Server className="w-4 h-4 text-blue-300" />}
      color="bg-blue-600/20"
      badge={
        <div className="flex items-center gap-1.5">
          {preemptible && (
            <Badge variant="yellow">
              <Zap className="w-3 h-3" />
              preemptible
            </Badge>
          )}
          <Badge variant="blue">{count}× instance{count > 1 ? 's' : ''}</Badge>
        </div>
      }
    >
      {/* VM illustration */}
      <div className="py-3 flex gap-3">
        <div className="w-16 h-16 rounded-xl bg-blue-500/10 border border-blue-500/20 flex flex-col items-center justify-center shrink-0 gap-1">
          <Server className="w-7 h-7 text-blue-400" />
          {count > 1 && (
            <span className="text-[10px] font-bold text-blue-400">×{count}</span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 flex-1">
          <StatPill icon={<Cpu className="w-3.5 h-3.5" />} label="vCPU" value={cpu} color="blue" />
          <StatPill icon={<MemoryStick className="w-3.5 h-3.5" />} label="RAM" value={ram ? `${ram} GB` : undefined} color="purple" />
          <StatPill icon={<HardDrive className="w-3.5 h-3.5" />} label="Disk" value={disk ? `${disk} GB` : undefined} color="cyan" />
        </div>
      </div>

      {s['vm_name'] && <Row icon={<Tag className="w-3.5 h-3.5" />} label="Name" value={s['vm_name']} mono />}
      {s['platform_id'] && <Row icon={<Cpu className="w-3.5 h-3.5" />} label="Platform" value={s['platform_id']} mono />}
      {s['image_id'] && <Row icon={<Hash className="w-3.5 h-3.5" />} label="Image ID" value={s['image_id']} mono dim />}
    </SectionCard>
  )
}

function StatPill({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value?: string
  color: 'blue' | 'purple' | 'cyan' | 'green'
}) {
  const colors = {
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    green: 'bg-green-500/10 text-green-400 border-green-500/20',
  }
  return (
    <div className={clsx('rounded-lg border px-2 py-2 flex flex-col items-center gap-1', colors[color])}>
      {icon}
      <span className="text-[11px] font-bold">{value ?? '—'}</span>
      <span className="text-[9px] uppercase tracking-wide opacity-70">{label}</span>
    </div>
  )
}

function AuthSection({ s }: { s: Record<string, string> }) {
  return (
    <SectionCard
      title="Authentication"
      icon={<KeyRound className="w-4 h-4 text-yellow-300" />}
      color="bg-yellow-600/20"
    >
      {s['oauth_token'] && (
        <Row icon={<KeyRound className="w-3.5 h-3.5" />} label="OAuth Token" value={s['oauth_token']} secret mono />
      )}
      {s['cloud_id'] && (
        <Row icon={<Cloud className="w-3.5 h-3.5" />} label="Cloud ID" value={s['cloud_id']} mono />
      )}
      {s['folder_id'] && (
        <Row icon={<FolderOpen className="w-3.5 h-3.5" />} label="Folder ID" value={s['folder_id']} mono />
      )}
      {s['zone_id'] && (
        <Row icon={<MapPin className="w-3.5 h-3.5" />} label="Zone" value={s['zone_id']} mono />
      )}
    </SectionCard>
  )
}

function NetworkSection({ s }: { s: Record<string, string> }) {
  const publicIp = s['public_ip']?.toLowerCase() === 'true'
  return (
    <SectionCard
      title="Network"
      icon={<Network className="w-4 h-4 text-green-300" />}
      color="bg-green-600/20"
      badge={
        publicIp ? (
          <Badge variant="green">
            <Globe className="w-3 h-3" />
            Public IP
          </Badge>
        ) : (
          <Badge variant="gray">Private only</Badge>
        )
      }
    >
      {s['network_id'] && (
        <Row icon={<Network className="w-3.5 h-3.5" />} label="Network ID" value={s['network_id']} mono dim />
      )}
      {s['subnet_id'] && (
        <Row icon={<Wifi className="w-3.5 h-3.5" />} label="Subnet ID" value={s['subnet_id']} mono dim />
      )}
      {s['security_group_id'] && (
        <Row icon={<Shield className="w-3.5 h-3.5" />} label="Security Group" value={s['security_group_id']} mono dim />
      )}
    </SectionCard>
  )
}

function SshSection({ s }: { s: Record<string, string> }) {
  const pubKey = s['public_key'] ?? ''
  const keyParts = pubKey.trim().split(' ')
  const keyType = keyParts[0]
  const keyComment = keyParts[2]
  const keyPreview = keyParts[1]
    ? keyParts[1].slice(0, 20) + '…' + keyParts[1].slice(-8)
    : '—'

  return (
    <SectionCard
      title="SSH Access"
      icon={<Terminal className="w-4 h-4 text-purple-300" />}
      color="bg-purple-600/20"
    >
      {s['user'] && (
        <Row icon={<User className="w-3.5 h-3.5" />} label="User" value={s['user']} mono />
      )}
      <div className="py-1.5 flex items-start gap-2">
        <span className="text-gray-600 mt-0.5 shrink-0 w-4">
          <KeyRound className="w-3.5 h-3.5" />
        </span>
        <span className="text-xs text-gray-500 shrink-0 w-28">Public Key</span>
        <div className="flex flex-col gap-0.5 min-w-0">
          {keyType && (
            <span className="text-[10px] text-purple-400 font-mono">{keyType}</span>
          )}
          <span className="text-xs font-mono text-gray-400 break-all">{keyPreview}</span>
          {keyComment && (
            <span className="text-[10px] text-gray-600">{keyComment}</span>
          )}
        </div>
      </div>
    </SectionCard>
  )
}

function S3Section({ s }: { s: Record<string, string> }) {
  return (
    <SectionCard
      title="S3 Storage"
      icon={<Database className="w-4 h-4 text-cyan-300" />}
      color="bg-cyan-600/20"
    >
      {s['endpoint'] && (
        <Row icon={<Globe className="w-3.5 h-3.5" />} label="Endpoint" value={s['endpoint']} mono />
      )}
      {s['bucket'] && (
        <Row icon={<Database className="w-3.5 h-3.5" />} label="Bucket" value={s['bucket']} mono />
      )}
    </SectionCard>
  )
}

function CoordinatorSection({ s }: { s: Record<string, string> }) {
  return (
    <SectionCard
      title="Coordinator"
      icon={<Link className="w-4 h-4 text-orange-300" />}
      color="bg-orange-600/20"
    >
      {s['url'] && (
        <Row icon={<Link className="w-3.5 h-3.5" />} label="URL" value={s['url']} mono />
      )}
    </SectionCard>
  )
}

function OvpnSection({ s }: { s: Record<string, string> }) {
  return (
    <SectionCard
      title="OpenVPN"
      icon={<Shield className="w-4 h-4 text-red-300" />}
      color="bg-red-600/20"
    >
      {s['instance_id'] && (
        <Row icon={<Hash className="w-3.5 h-3.5" />} label="Instance ID" value={s['instance_id']} mono dim />
      )}
    </SectionCard>
  )
}

function GenericSection({ name, s }: { name: string; s: Record<string, string> }) {
  return (
    <SectionCard
      title={`[${name}]`}
      icon={<Tag className="w-4 h-4 text-gray-300" />}
      color="bg-gray-600/20"
    >
      {Object.entries(s).map(([k, v]) => (
        <Row key={k} label={k} value={v} mono />
      ))}
    </SectionCard>
  )
}

// ── Main export ───────────────────────────────────────────────────────────────

interface ConfigPreviewProps {
  text: string
  className?: string
}

export function ConfigPreview({ text, className }: ConfigPreviewProps) {
  const ini = parseIni(text)
  const sections = Object.entries(ini).filter(([k]) => k !== '__root__')

  if (sections.length === 0) {
    return (
      <div className="text-center py-8 text-xs text-gray-600">
        No sections detected — check the file format
      </div>
    )
  }

  return (
    <div className={clsx('grid grid-cols-1 gap-3', className)}>
      {sections.map(([name, fields]) => {
        switch (name) {
          case 'VM':        return <VmSection key={name} s={fields} />
          case 'AUTH':      return <AuthSection key={name} s={fields} />
          case 'NETWORK':   return <NetworkSection key={name} s={fields} />
          case 'SSH':       return <SshSection key={name} s={fields} />
          case 'S3':        return <S3Section key={name} s={fields} />
          case 'COORDINATOR': return <CoordinatorSection key={name} s={fields} />
          case 'OVPN':      return <OvpnSection key={name} s={fields} />
          default:          return <GenericSection key={name} name={name} s={fields} />
        }
      })}
    </div>
  )
}
