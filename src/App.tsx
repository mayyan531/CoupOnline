import { Leva } from 'leva';
import { isHost } from 'playroomkit';
import { useState } from 'react'
import UI from './components/UI';

const DEBUG = true;

function App() {
  return (
    <>
      {/* Controls for pause game */}
      <Leva hidden={!DEBUG || !isHost()} />

      <UI />
    </>
  )
}

export default App
