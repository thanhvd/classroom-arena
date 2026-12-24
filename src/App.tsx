import { useLayoutEffect } from 'preact/hooks'
import { Drawer, drawerOpener } from './Drawer'
import { Lobby } from './Lobby'
import { MessageArea } from './messages'
import { Stage } from './Stage'
import { openGame } from './turn'

export function App() {
  const opener = drawerOpener.value

  // The cleanup runs after the page has stopped being inert; before that it cannot take focus.
  useLayoutEffect(() => {
    if (opener) return () => opener.focus()
  }, [opener])

  return (
    <>
      <main inert={opener !== null}>
        {openGame.value ? <Stage game={openGame.value} /> : <Lobby />}
      </main>
      {opener && <Drawer />}
      <MessageArea />
    </>
  )
}
