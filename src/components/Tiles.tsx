import { styled } from "@yak/react";
import type { Player } from "@/domain/game";
import { color, font } from "@/theme/tokens.yak";
import { Disc } from "./ui";

export type TileData = { label: string; value: string; player?: Player; detail?: string };

const Grid = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
`;
const Tile = styled.div`
  min-width: 0;
  padding: 12px 14px;
  border: 2px solid ${color.ink};
  border-radius: 14px;
  background: ${color.card};
`;
const Label = styled.dt`font-size: 13.5px; line-height: 1.25; color: ${color.inkSoft};`;
const Value = styled.dd`margin-top: 4px; font-family: ${font.display}; font-size: 28px; line-height: 1.15;`;
const Who = styled.dd`
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 6px;
  font-size: 15px;
  font-weight: 750;
  & > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;
const Detail = styled.dd`margin-top: 3px; font-size: 13px; color: ${color.inkSoft};`;

export function Tiles({ tiles }: { tiles: TileData[] }) {
  return (
    <Grid>
      {tiles.map(({ label, value, player, detail }) => (
        <Tile key={label}>
          <Label>{label}</Label>
          <Value>{value}</Value>
          {player && <Who><Disc name={player.name} hue={player.color} size={22} /><span>{player.name}</span></Who>}
          {detail && <Detail>{detail}</Detail>}
        </Tile>
      ))}
    </Grid>
  );
}
