import { canonical } from '@/lib/site';
import type { LangContent } from '@/components/LangPage';

export const HREFLANG = {
    en: canonical('/'),
    ru: canonical('/ru'),
    pt: canonical('/pt'),
    'x-default': canonical('/'),
};

export const RU: LangContent = {
    lang: 'ru', path: '/ru',
    title: 'Dice Chess играть онлайн: шахматы с кубиками, правила',
    description: 'Dice Chess: шахматы, где кубики выбирают фигуру. Бросьте три кубика, походите подходящей фигурой и захватите короля. Бесплатно, без регистрации.',
    h1: 'Dice Chess: шахматы с кубиками',
    intro: 'Обычная доска и обычные ходы фигур, но каждый ход вы бросаете три кубика, а они решают, какой фигурой можно ходить. Игра бесплатная, без регистрации и скачивания, и в неё можно играть с другом онлайн по одной ссылке или против компьютера Stockfish (три уровня: Easy, Normal, Hard).',
    sections: [
        { h2: 'Как играть', items: [
            'В начале хода бросьте три кубика. На каждом выпадает тип фигуры: пешка, конь, слон, ладья, ферзь или король.',
            'Можно сделать один ход любой фигурой, чей тип выпал хотя бы на одном кубике. Если тип выпал дважды, ход всё равно один.',
            'Фигуры ходят как в обычных шахматах. Рокировка возможна, только если выпал король. Взятия на проходе и превращения пешки нет.',
            'Нельзя делать ход, после которого ваш король остаётся под ударом.',
            'Если подходящих ходов нет, ход пропускается.',
            'Выигрывает тот, кто захватит короля соперника.'] },
        { h2: 'Как играть онлайн с другом', p: 'Создайте игру, скопируйте ссылку-приглашение и отправьте другу. Когда он откроет ссылку, партия начнётся. Если соединение пропало, откройте ту же ссылку в том же браузере, и вы продолжите игру.' },
        { h2: 'Шансы', p: 'Каждый кубик выбирает тип среди фигур, которые у вас ещё остались. В начале партии вероятность, что нужный тип выпадет хотя бы на одном из трёх кубиков, равна 42%. По мере обмена фигур она растёт. В первом броске у белых нет ходов в 29,6% случаев, потому что выпали только ладьи, слоны, ферзь и король.' },
        { h2: 'Советы новичкам', items: [
            'Кубики выбирают тип фигуры, а не конкретную фигуру. Считайте, какие типы у вас ещё остались.',
            'Держите у короля хотя бы два пути спасения разных типов: нужный кубик может не выпасть.',
            'Не выводите ферзя слишком рано: если выпадет ферзь, ходить придётся им, даже когда это невыгодно.',
            'Каждый шаг пешки требует кубика с пешкой, поэтому не спешите: на последней горизонтали пешка превращается в фигуру на ваш выбор.',
            'Открывайте слонов и ладей пешечными ходами. В первом броске ходить могут только пешки и кони.'] },
        { h2: 'Частые вопросы', items: [
            'Игра бесплатная? Да. Без рекламы, регистрации и установки, работает в браузере на телефоне и компьютере.',
            'Что если пропало соединение? Откройте ту же ссылку в том же браузере, место за вами сохраняется.',
            'Можно ли жульничать с кубиками? Нет, в онлайн-партии кубики бросает сервер и он же проверяет каждый ход.',
            'Можно ли играть против компьютера? Да: на главной странице нажмите Easy, Normal или Hard в блоке «Play vs Stockfish». Компьютер выбирает лучший ход из тех, что разрешают ваши кубики.',
            'Как выиграть? Захватите короля соперника. Отдельного объявления мата нет.'] },
    ],
    cta: 'Готовы бросить кубики? Играйте бесплатно, без регистрации.', play: 'Играть в Dice Chess',
    guide: 'Подробные правила и советы на английском: How to play', updated: 'Обновлено',
};

export const PT: LangContent = {
    lang: 'pt', path: '/pt',
    title: 'Dice Chess jogar online: xadrez com dados, regras',
    description: 'Dice Chess: xadrez em que os dados escolhem a peça. Role três dados, mova uma peça correspondente e capture o rei. Grátis, sem cadastro.',
    h1: 'Dice Chess: xadrez com dados',
    intro: 'O tabuleiro e os movimentos são os do xadrez, mas a cada turno você rola três dados e eles decidem qual peça pode se mover. O jogo é grátis, sem cadastro e sem download, e você pode jogar online com um amigo por um único link ou contra o computador Stockfish (três níveis: Easy, Normal e Hard).',
    sections: [
        { h2: 'Como jogar', items: [
            'No início do turno, role três dados. Cada dado mostra um tipo de peça: peão, cavalo, bispo, torre, dama ou rei.',
            'Você pode mover uma peça cujo tipo apareça em pelo menos um dado. Se o mesmo tipo aparecer duas vezes, você ainda faz só um movimento.',
            'As peças se movem como no xadrez normal. O roque só é possível quando sai o rei nos dados. Não há en passant, mas o peão promove ao chegar na última fileira.',
            'Não é permitido fazer um movimento que deixe o seu rei sob ataque.',
            'Se nenhuma peça correspondente puder se mover, o turno é pulado.',
            'Vence quem capturar o rei do adversário.'] },
        { h2: 'Como jogar online com um amigo', p: 'Crie uma partida, copie o link de convite e envie ao seu amigo. Quando ele abrir o link, o jogo começa. Se a conexão cair, abra o mesmo link no mesmo navegador para voltar à partida.' },
        { h2: 'As probabilidades', p: 'Cada dado escolhe entre os tipos de peça que você ainda tem. No início, a chance de um tipo específico aparecer em pelo menos um dos três dados é de 42%, e ela sobe conforme as peças são trocadas. Na primeira jogada, as brancas ficam sem movimento em 29,6% dos casos.' },
        { h2: 'Dicas para iniciantes', items: [
            'Os dados escolhem o tipo da peça, não uma peça específica. Conte quais tipos você ainda tem.',
            'Deixe o seu rei com pelo menos duas saídas de tipos diferentes: o dado certo pode não aparecer.',
            'Não traga a dama cedo demais: se ela sair nos dados, pode ser que você tenha de movê-la mesmo sem querer.',
            'Cada passo do peão exige um dado de peão, então escolha bem quando avançar.',
            'Abra caminho para bispos e torres com movimentos de peão. No primeiro lance só peões e cavalos podem mover.'] },
        { h2: 'Perguntas frequentes', items: [
            'O jogo é grátis? Sim. Sem anúncios, cadastro ou instalação, direto no navegador do celular ou do computador.',
            'E se a conexão cair? Abra o mesmo link no mesmo navegador: o seu lugar fica guardado.',
            'Dá para trapacear nos dados? Não. No jogo online o servidor rola os dados e confere cada lance.',
            'Dá para jogar contra o computador? Sim: na página inicial, toque em Easy, Normal ou Hard em «Play vs Stockfish». O computador escolhe o melhor lance entre os que os dados permitem.',
            'Como se vence? Capturando o rei do adversário. Não há anúncio separado de xeque-mate.'] },
    ],
    cta: 'Pronto para rolar os dados? Jogue grátis, sem cadastro.', play: 'Jogar Dice Chess',
    guide: 'Regras completas e estratégia, em inglês: How to play', updated: 'Atualizado em',
};
