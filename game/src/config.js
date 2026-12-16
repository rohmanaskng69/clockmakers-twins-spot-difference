'use strict';
/* The Clockmaker's Twins — shared layout + palette.
   Canvas is a fixed 1280x720 stage; both pictures are 580x500 panels so a
   difference has identical panel-local coordinates in either twin. */
const W = 1280, H = 720;
const PANEL_W = 580, PANEL_H = 500, PANEL_Y = 118;
const PANEL_X = [36, 664];              // left twin, right twin
const HIT_R = 38;                       // generous, unambiguous (diffs are 80px+ apart)
const INK = '#2b1c10';
const BRASS = '#e8b34b', BRASS_D = '#9a6b1e', CREAM = '#f7ead2';
const FOUND = '#2ee6a8', WRONG = '#ff5a4e';
const LEVELS = 12;
/* Differences per level: a gentle 5 -> 10 ramp. Later visits to a room hide
   quieter kinds of change (detail / mirror / pattern before pop-outs). */
const LEVEL_DIFFS = [5, 5, 6, 6, 7, 7, 7, 8, 8, 9, 9, 10];
const PAR_SECONDS = [150, 150, 170, 170, 190, 190, 200, 215, 215, 235, 235, 260];
