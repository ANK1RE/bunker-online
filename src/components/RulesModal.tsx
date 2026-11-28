import { AlertTriangle, DoorClosed, Eye, MessageSquare, Vote, Users } from "lucide-react";
import { Dialog } from "./ui/dialog";
import { Badge } from "./ui/badge";

export function RulesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Правила бункера"
      description="Коротко: выживите, договоритесь и не доверяйте никому."
      size="lg"
    >
      <div className="space-y-5 text-sm leading-relaxed text-bunker-300">
        <section className="rounded-xl border border-amber-500/25 bg-amber-500/[0.05] p-3.5">
          <div className="mb-1.5 flex items-center gap-2 font-semibold text-amber-200">
            <AlertTriangle size={15} /> Сигнал тревоги
          </div>
          <p>
            Снаружи — катастрофа. В бункере ограниченное число мест. Каждый игрок получает
            профессию, здоровье, навык, багаж и скрытый факт. Ваша задача — убедить остальных,
            что именно вы нужны бункеру, и пережить голосования.
          </p>
        </section>

        <section>
          <h4 className="mb-2 font-display text-sm uppercase tracking-[0.16em] text-bunker-100">
            Ход партии
          </h4>
          <ol className="space-y-2">
            {[
              ["Лобби", "Хост настраивает комнату и запускает игру. Нужно минимум 4 игрока."],
              ["Раздача", "Каждый получает 5 личных карт. Бункер получает общие характеристики."],
              ["Раскрытие", "По кругу каждый открывает одну карту за раунд. Всего 5 раундов. Можно пропустить."],
              ["Обсуждение", "Свободный чат. Доказывайте полезность, ловите противоречия, торгуйтесь."],
              ["Голосование", "Тайно выберите, кто покинет бункер. При ничьей — повторное голосование."],
              ["Изгнание", "Выбывший раскрывает все карты и становится зрителем."],
              ["Финал", "Когда живых не больше, чем мест в бункере, выжившие побеждают."],
            ].map(([title, text], index) => (
              <li key={title} className="flex gap-3 rounded-lg border border-bunker-600/50 bg-bunker-900/50 p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-bunker-700 font-mono text-[10px] text-toxic">
                  {index + 1}
                </span>
                <div>
                  <span className="font-semibold text-bunker-100">{title}. </span>
                  <span>{text}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-bunker-600/50 bg-bunker-900/50 p-3">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-bunker-100">
              <Users size={14} className="text-toxic" /> Состав
            </div>
            <p className="text-xs">4–16 игроков. Оптимально 6–12. Мест в бункере обычно ceil(N/2) − 1.</p>
          </div>
          <div className="rounded-xl border border-bunker-600/50 bg-bunker-900/50 p-3">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-bunker-100">
              <Eye size={14} className="text-sky-300" /> Скрытая информация
            </div>
            <p className="text-xs">Чужие нераскрытые карты видит только владелец. Голоса — тайные.</p>
          </div>
          <div className="rounded-xl border border-bunker-600/50 bg-bunker-900/50 p-3">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-bunker-100">
              <MessageSquare size={14} className="text-amber-300" /> Общение
            </div>
            <p className="text-xs">Текстовый чат в реальном времени. Говорите, блефуйте, заключайте союзы.</p>
          </div>
          <div className="rounded-xl border border-bunker-600/50 bg-bunker-900/50 p-3">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-bunker-100">
              <Vote size={14} className="text-fuchsia-300" /> Голосование
            </div>
            <p className="text-xs">Один голос на живого игрока. Себя выбрать нельзя. Ничья — ран-офф.</p>
          </div>
        </section>

        <section>
          <h4 className="mb-2 font-display text-sm uppercase tracking-[0.16em] text-bunker-100">
            Редкость карт
          </h4>
          <div className="flex flex-wrap gap-1.5">
            <Badge tone="default">Обычная · 60%</Badge>
            <Badge tone="good">Необычная · 25%</Badge>
            <Badge tone="info">Редкая · 12%</Badge>
            <Badge tone="warn">Легендарная · 3%</Badge>
          </div>
          <p className="mt-2 text-xs text-bunker-400">
            Легендарные карты могут быть как спасением, так и приговором. Читайте формулировку.
          </p>
        </section>

        <section className="flex items-start gap-2 rounded-xl border border-bunker-600/50 bg-bunker-900/50 p-3 text-xs">
          <DoorClosed size={15} className="mt-0.5 shrink-0 text-toxic" />
          <p>
            Хост может добавлять ботов, исключать игроков, менять таймеры и запускать новую партию.
            При потере связи игрок переподключается автоматически.
          </p>
        </section>
      </div>
    </Dialog>
  );
}
