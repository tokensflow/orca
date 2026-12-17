import { memo, type ComponentProps } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { NativeChatComposerWorkspace } from './NativeChatComposerWorkspace'
import { useMinimalHides } from '@/minimal/minimal-store'

export const NativeChatComposerDetails = memo(function NativeChatComposerDetails(
  props: ComponentProps<typeof NativeChatComposerWorkspace>
): React.JSX.Element | null {
  const shown = useAppStoreKey(
    'settings',
    (settings) => settings?.nativeChatComposerDetails === true
  )
  const minimalHides = useMinimalHides('composerWorkspace')
  return shown && !minimalHides ? <NativeChatComposerWorkspace {...props} /> : null
})
