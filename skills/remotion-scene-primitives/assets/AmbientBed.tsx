import React from 'react';
import { Audio } from '@remotion/media';
import { interpolate, staticFile, useVideoConfig } from 'remotion';
import { clamp } from './tokens';

type Props = {
  /** A loopable recording under public/, e.g. 'sfx/ambient/windy-desert.mp3'. */
  src: string;
  /** The bed's level once faded in, 0-1. */
  level?: number;
  /** Seconds the bed takes to rise from silence at the start. */
  fadeIn?: number;
  /** Seconds the bed takes to fall to silence, ending on the last frame. */
  fadeOut?: number;
};

/**
 * The film's floor: one recorded ambience, looped under every shot, rising from silence with the first picture and
 * falling to silence on the last frame. The volume is a frame callback, so nothing re-renders per frame. Mount it
 * once at the composition's root (inside a shot's Sequence it would restart at every cut). Needs @remotion/media.
 */
export const AmbientBed: React.FC<Props> = ({ src, level = 0.8, fadeIn = 1.2, fadeOut = 1.8 }) => {
  const { fps, durationInFrames: end } = useVideoConfig();
  return (
    <Audio
      name="ambient bed"
      src={staticFile(src)}
      loop
      volume={(f) => interpolate(f, [0, fadeIn * fps, end - fadeOut * fps, end], [0, level, level, 0], clamp)}
    />
  );
};
