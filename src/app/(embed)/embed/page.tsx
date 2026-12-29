import { Game } from '@/components/Game';

export default function Page() {
    return (
        <div className="dc-embed">
            <Game />
            <footer className="bg-[#312e2b] text-center text-xs text-[#989693] pb-3 font-sans">
                <a href="https://dicechess.silentkillerop.me" target="_blank" rel="noopener" className="underline hover:text-white">Dice Chess</a>, free online
            </footer>
        </div>
    );
}
