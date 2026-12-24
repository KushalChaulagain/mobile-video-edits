import React from 'react';
import {Composition} from 'remotion';
import {Reel} from './Reel';
export const Root: React.FC = () => (
  <Composition id="Reel" component={Reel} width={1080} height={1920} fps={60} durationInFrames={960} />
);
