import { globalStyle } from "@yak/react";
import { color, font } from "./tokens.yak";

globalStyle`
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html {
    height: 100%;
    background: ${color.paperDeep};
    -webkit-text-size-adjust: 100%;
    text-size-adjust: 100%;
  }
  body {
    height: 100%;
    overflow: hidden;
    overscroll-behavior: none;
    color: ${color.ink};
    font-family: ${font.body};
    font-size: 16px;
    font-weight: 550;
    line-height: 1.35;
    -webkit-font-smoothing: antialiased;
    -webkit-tap-highlight-color: transparent;
  }
  button, a {
    font: inherit;
    color: inherit;
    text-decoration: none;
    background: none;
    border: 0;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  input { font: inherit; color: inherit; }
  ul, ol { list-style: none; }
  :focus-visible { outline: 3px solid ${color.tealBright}; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 1ms !important; animation-delay: 0ms !important; transition-duration: 1ms !important; }
  }
  html[data-calm] *, html[data-calm] *::before, html[data-calm] *::after {
    animation-duration: 1ms !important; animation-delay: 0ms !important; transition-duration: 1ms !important;
  }
`;
