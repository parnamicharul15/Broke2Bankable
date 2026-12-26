import { useState } from "react";
import { Check, Flame, Plus, RotateCcw, Trash2 } from "lucide-react";
import { FounderProfile, SprintTask } from "../types/b2b";

interface DailySprintViewProps {
  profile: FounderProfile;
  tasks: SprintTask[];
  streakDays: number;
  onToggleTask: (id: string) => void;
  onAddTask: (title: string, minutes: number, block: SprintTask["block"]) => void;
  onDeleteTask: (id: string) => void;
  onRegenerate: () => void;
}

export function DailySprintView({
  profile,
  tasks,
  streakDays,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onRegenerate,
}: DailySprintViewProps) {
  const [title, setTitle] = useState("");
  const [minutes, setMinutes] = useState(25);
  const [block, setBlock] = useState<SprintTask["block"]>("Sell");

  const doneCount = tasks.filter((t) => t.completed).length;
  const totalMinutes = tasks.reduce((a, t) => a + t.minutes, 0);
  const doneMinutes = tasks
    .filter((t) => t.completed)
    .reduce((a, t) => a + t.minutes, 0);
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  const ordersFor2k = Math.max(
    1,
    Math.ceil(2000 / Math.max(1, profile.unitEconomics.sellingPrice))
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask(title.trim(), Math.max(10, minutes), block);
    setTitle("");
  };

  return (
    <div className="space-y-6 animate-enter">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs text-[#FCD34D] flex items-center gap-1.5 font-medium">
            <Flame className="w-3.5 h-3.5" />
            {streakDays}-day co-founder streak
          </p>
          <h1 className="font-display text-3xl font-semibold mt-1 tracking-tight">
            Today’s ₹2,000 Sprint
          </h1>
          <p className="text-sm text-slate-200 mt-1">
            Tailored to your <strong>{profile.dailyHours} hrs/day</strong> window
            — about <strong>{ordersFor2k} orders</strong> hits ₹2,000 revenue.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div className="text-right font-mono tabular-nums">
            <p className="text-3xl font-semibold text-[#FCD34D]">{pct}%</p>
            <p className="text-xs text-slate-300">
              {doneMinutes} / {totalMinutes} min
            </p>
          </div>
          <button
            type="button"
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Refresh plan
          </button>
        </div>
      </div>

      {/* Checklist */}
      <section className="rounded-2xl bg-[#0F1F3A]/85 backdrop-blur-xl border border-[#243B63] overflow-hidden">
        <div className="divide-y divide-[#1F3559]">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`px-5 py-4 flex items-center justify-between gap-4 transition-colors ${
                task.completed ? "bg-[#142B52]/75" : "hover:bg-[#14294D]"
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleTask(task.id)}
                className="flex items-start gap-3.5 text-left flex-1 min-w-0 cursor-pointer"
              >
                <span
                  className={`w-5 h-5 rounded-md mt-0.5 flex items-center justify-center border shrink-0 transition-colors ${
                    task.completed
                      ? "bg-[#F59E0B] border-[#F59E0B] text-[#081120]"
                      : "bg-[#0B172E] border-[#36558A]"
                  }`}
                >
                  {task.completed && <Check className="w-3.5 h-3.5" />}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      task.completed
                        ? "line-through text-slate-500"
                        : "text-slate-100"
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {task.block} · {task.impact}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs text-[#FBBF24] tabular-nums">
                  {task.minutes}m
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="p-1 text-slate-500 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Task Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 bg-[#0B172E] border-t border-[#223B64] grid grid-cols-1 sm:grid-cols-12 gap-2.5"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a focused sprint task…"
            className="sm:col-span-6 px-3.5 py-2 rounded-lg text-sm bg-[#0B172E] border border-[#27426E] text-white placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
          />
          <select
            value={block}
            onChange={(e) => setBlock(e.target.value as SprintTask["block"])}
            className="sm:col-span-2 px-3 py-2 rounded-lg text-xs bg-[#0B172E] border border-[#27426E] text-white placeholder:text-slate-400"
          >
            <option value="Sell">Sell</option>
            <option value="Build">Build</option>
            <option value="Evidence">Evidence</option>
            <option value="Finance">Finance</option>
          </select>
          <input
            type="number"
            min={10}
            max={240}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="sm:col-span-2 px-3 py-2 rounded-lg text-xs font-mono bg-[#0B172E] border border-[#27426E] text-white placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-br from-[#122952] via-[#0E2142] to-[#0A1833] text-white border border-[#284675] hover:bg-[#1D4ED8] disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </form>
      </section>
    </div>
  );
}
