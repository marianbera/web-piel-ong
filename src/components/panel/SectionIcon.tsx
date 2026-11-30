import type { ComponentType, SVGProps } from "react";
import {
  HandHeartIcon,
  HandshakeIcon,
  HeartIcon,
  HomeIcon,
  ImageIcon,
  MedalIcon,
  NewspaperIcon,
  ShieldIcon,
  TeamIcon,
} from "@/components/ui/icons";
import type { PanelIcon } from "@/lib/admin/sections";

const ICONS: Record<PanelIcon, ComponentType<SVGProps<SVGSVGElement>>> = {
  home: HomeIcon,
  image: ImageIcon,
  team: TeamIcon,
  news: NewspaperIcon,
  heart: HeartIcon,
  medal: MedalIcon,
  handshake: HandshakeIcon,
  shield: ShieldIcon,
  donations: HandHeartIcon,
};

export default function SectionIcon({
  icon,
  ...props
}: { icon: PanelIcon } & SVGProps<SVGSVGElement>) {
  const Icon = ICONS[icon];
  return <Icon aria-hidden {...props} />;
}
