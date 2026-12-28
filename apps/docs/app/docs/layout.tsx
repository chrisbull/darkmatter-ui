import { pages } from './source';
import { Shell } from './shell';
import './catalog.css';
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell pages={pages}>{children}</Shell>;
}
