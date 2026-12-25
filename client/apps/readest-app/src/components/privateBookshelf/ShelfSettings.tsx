import { Button, Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/react';
import { AudioLines, ChevronRight, Headphones, Info, LayoutGrid, LogOut, Palette, Server, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { Capabilities, PrivateBookshelfApi, PublicUser, Voice } from '@/services/privateBookshelf';
import { expandNowPlaying } from '@/services/privateBookshelf/playbackNavigation';
import { usePreviewClip } from './AdminTtsUi';
import { VoiceCatalog } from './VoiceCatalog';
import { SourceLink } from './SourceLink';
import AccountSecurity from './AccountSecurity';
import { ColorSchemeSheet, useCurrentScheme } from './ColorSchemeSheet';
import s from './Shelf.module.css';

export function ShelfAccountLinks({ ready, admin, onLogout }: {
  ready: boolean;
  admin: boolean;
  onLogout: () => void;
}) {
  return <>
    {/* Admin entry exists only for admins — absent, not disabled, for members. */}
    {ready && admin && <a className={s['service']} aria-label='后台管理（书籍 / 用户）' href='/readest/admin.html'>
      <span className={s['rowIcon']}><LayoutGrid size={20} /></span><span>后台管理<small>书库、任务、成员与服务配置</small></span><ChevronRight size={18} />
    </a>}
    {ready && <Button className={`${s['service']} ${s['logoutRow']}`} aria-label='退出登录' onClick={onLogout}>
      <span className={s['rowIcon']}><LogOut size={20} /></span><span>退出登录<small>退出后将停止当前朗读</small></span>
    </Button>}
  </>;
}

type SettingsProps = {
  api: PrivateBookshelfApi | null;
  user: PublicUser | null;
  capabilities: Capabilities | null;
  connectionError: string;
  hostForm: ReactNode;
  hasPlayer: boolean;
  security?: 'setup' | 'verified' | null;
  onClose: () => void;
  children: ReactNode;
};

export function ShelfSettings({ api, user, capabilities, connectionError, hostForm, hasPlayer, security, onClose, children }: SettingsProps) {
  const [schemeOpen, setSchemeOpen] = useState(false);
  const currentScheme = useCurrentScheme();
  const displayName = user?.display_name || user?.username || '';
  return <>
    {user && <div className={s['account']}>
      <span className={s['avatar']} aria-hidden='true'>{displayName.slice(0, 1).toUpperCase()}</span>
      <span>{displayName} <span className={s['badge']}>{user.role === 'admin' ? '管理员' : '成员'}</span>
        <small>@{user.username} · 私有书架账号</small></span>
      {hasPlayer && <Button className={s['secondary']} onClick={() => {
        onClose();
        expandNowPlaying();
      }}><Headphones size={18} />打开播放器</Button>}
    </div>}
    <h3 className={s['groupTitle']}>外观</h3>
    <div className={s['groupCard']}>
      <Button className={s['service']} aria-haspopup='dialog' onClick={() => setSchemeOpen(true)}>
        <span className={s['rowIcon']}><Palette size={20} /></span>
        <span>配色<small>与阅读器同一套方案，改动同步整个 App</small></span>
        <span className={s['rowValue']}>
          {currentScheme.dot && <span className={s['schemeEntryDot']} style={{ background: currentScheme.dot }} aria-hidden='true' />}
          {currentScheme.label}<ChevronRight size={18} />
        </span>
      </Button>
    </div>
    <h3 className={s['groupTitle']}>账号</h3>
    <div className={s['groupCard']}>
      {api && <Disclosure key={security ?? 'settings'} defaultOpen={!!security}>
        <DisclosureButton className={s['service']}>
          <span className={s['rowIcon']}><ShieldCheck size={20} /></span>
          <span>账号与安全<small>登录方式、会话与登录记录</small></span><ChevronRight size={18} />
        </DisclosureButton>
        <DisclosurePanel className={s['panel']}>
          <AccountSecurity api={api} verified={security === 'verified'} onClose={onClose} />
        </DisclosurePanel>
      </Disclosure>}
    </div>
    <h3 className={s['groupTitle']}>听书</h3>
    <div className={s['groupCard']}>
      {api && <Disclosure key={security ? 'closed' : 'voices'} defaultOpen={!security}>
        <DisclosureButton className={s['service']}>
          <span className={s['rowIcon']}><AudioLines size={20} /></span>
          <span>音色试听<small>仅试听，不更改朗读音色；试听会消耗用量</small></span><ChevronRight size={18} />
        </DisclosureButton>
        <DisclosurePanel className={s['panel']}><ShelfVoices api={api} /></DisclosurePanel>
      </Disclosure>}
    </div>
    <h3 className={s['groupTitle']}>书架服务</h3>
    <div className={s['groupCard']}>
      <Disclosure defaultOpen={!api || !!connectionError}>
        <DisclosureButton className={s['service']}>
          <span className={s['rowIcon']}><Server size={20} /></span>
          <span>连接与诊断<small>查看连接状态与后台地址</small></span><ChevronRight size={18} />
        </DisclosureButton>
        <DisclosurePanel className={s['panel']}>
          {hostForm}
          {api && <small>保存不同的后台地址后需要重新登录。</small>}
          {connectionError && <p className={s['error']} role='status'>{connectionError}</p>}
          {capabilities && <p role='status'>已连接 {capabilities.name} · API {capabilities.api_version} · TTS {capabilities.capabilities.tts_provider}</p>}
        </DisclosurePanel>
      </Disclosure>
      <Disclosure>
        <DisclosureButton className={s['service']}>
          <span className={s['rowIcon']}><Info size={20} /></span>
          <span>关于私有书架<small>应用信息、开源组件与开发背景</small></span><ChevronRight size={18} />
        </DisclosureButton>
        <DisclosurePanel className={s['panel']}>
          <div className={s['about']}>
            <p>私有书架基于 Readest 阅读器，支持在线阅读和多音色听书。</p>
            <p>项目采用 AGPL-3.0-only 许可证。开源组件和许可详情见源码中的 NOTICE.md 与 client/PROVENANCE.md。</p>
            <SourceLink url={capabilities?.source_url ?? null} />
          </div>
        </DisclosurePanel>
      </Disclosure>
      {children}
    </div>
    <ColorSchemeSheet open={schemeOpen} onClose={() => setSchemeOpen(false)} />
  </>;
}


function ShelfVoices({ api }: { api: PrivateBookshelfApi }) {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [status, setStatus] = useState('');
  const { error, loadingId, playingId, toggle, stop } = usePreviewClip();

  useEffect(() => {
    let active = true;
    setVoices([]);
    setStatus('正在读取音色…');
    stop();
    api.voices().then((result) => {
      if (!active) return;
      setVoices(result);
      setStatus('');
    }).catch(() => {
      if (active) setStatus('无法读取音色目录，请重新打开设置重试。');
    });
    return () => { active = false; };
  }, [api, stop]);

  const audition = (id: string) => {
    if (!voices.some((voice) => voice.id === id && voice.enabled)) return;
    toggle(id, async (signal) => {
      const { audio, contentType } = await api.speak({
        text: '这是私有书架的语音试听。', voiceId: id, signal,
      });
      return new Blob([audio], { type: contentType });
    });
  };
  return <>
    <small>仅试听，不更改正在朗读的音色。试听会消耗用量。</small>
    {status && <p role='status'>{status}</p>}
    {error && <p className={s['error']} role='alert'>{error}</p>}
    {!status && <div className={s['voices']}>
      <VoiceCatalog mode='audition' voices={voices.filter(v => v.enabled)} autoFocus={false}
        current='' value='' loadingId={loadingId} playingId={playingId} onSelect={audition} onPreview={audition} />
    </div>}
  </>;
}
