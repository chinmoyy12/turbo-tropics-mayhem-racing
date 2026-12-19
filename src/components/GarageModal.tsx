import React, { useState } from 'react';
import { Check, Coins, Lock, Shield, Sparkles, User, Wrench, X, Zap } from 'lucide-react';
import { DRIVERS } from '../data/drivers';
import { VEHICLES, getUpgradedStats } from '../data/vehicles';
import { SaveData, VehicleUpgradeLevels } from '../data/types';
import { getUpgradeCost } from '../engine/storage';

interface GarageModalProps {
  save: SaveData;
  onSelectVehicle: (id: string) => void;
  onUnlockVehicle: (id: string, cost: number) => void;
  onUpgradeVehicle: (vehicleId: string, stat: keyof VehicleUpgradeLevels, cost: number) => void;
  onSelectDriver: (id: string) => void;
  onUnlockDriver: (id: string, cost: number) => void;
  onClose: () => void;
  onHoverSound: () => void;
}

export const GarageModal: React.FC<GarageModalProps> = ({
  save,
  onSelectVehicle,
  onUnlockVehicle,
  onUpgradeVehicle,
  onSelectDriver,
  onUnlockDriver,
  onClose,
  onHoverSound,
}) => {
  const [tab, setTab] = useState<'vehicles' | 'drivers'>('vehicles');
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedVehicle =
    VEHICLES.find((v) => v.id === save.selectedVehicleId) ?? VEHICLES[0];
  const upgrades = save.upgrades[selectedVehicle.id] ?? {
    engine: 0,
    drift: 0,
    nitro: 0,
    armor: 0,
  };
  const stats = getUpgradedStats(selectedVehicle, upgrades);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-end bg-slate-950/55 p-3 sm:p-6 backdrop-blur-sm"
      data-testid="garage-modal"
    >
      <div className="glass-panel animate-modal-enter flex h-full max-h-[680px] w-full max-w-2xl flex-col rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <Wrench className="h-5 w-5 text-orange-400" />
            <div>
              <h2 className="font-tech text-lg font-bold tracking-wide text-white uppercase">
                Island Customs Garage
              </h2>
              <p className="text-xs text-slate-400">
                Customize vehicles, tune performance & select your driver
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-3 py-1.5 border border-amber-400/25">
              <Coins className="h-4 w-4 text-amber-400" />
              <span className="font-tech text-sm font-bold text-amber-300">
                {save.coins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              data-testid="close-garage-btn"
              aria-label="Close Garage"
              onClick={onClose}
              className="btn-secondary flex h-9 w-9 items-center justify-center rounded-lg"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/10 px-5 py-2.5 bg-slate-900/40">
          <button
            type="button"
            data-testid="garage-tab-vehicles"
            onClick={() => setTab('vehicles')}
            onMouseEnter={onHoverSound}
            className={`rounded-lg px-4 py-1.5 font-tech text-xs font-bold uppercase tracking-wider transition ${
              tab === 'vehicles'
                ? 'bg-orange-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            Vehicles & Upgrades
          </button>
          <button
            type="button"
            data-testid="garage-tab-drivers"
            onClick={() => setTab('drivers')}
            onMouseEnter={onHoverSound}
            className={`rounded-lg px-4 py-1.5 font-tech text-xs font-bold uppercase tracking-wider transition ${
              tab === 'drivers'
                ? 'bg-cyan-400 text-slate-950'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            Drivers & Specials
          </button>
          {feedback && (
            <div className="ml-auto flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              {feedback}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'vehicles' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {VEHICLES.map((v) => {
                  const unlocked = save.unlockedVehicles.includes(v.id);
                  const selected = save.selectedVehicleId === v.id;
                  const canAfford = save.coins >= v.unlockCost;
                  return (
                    <div
                      key={v.id}
                      data-testid={`vehicle-card-${v.id}`}
                      className={`rounded-xl border p-3.5 transition ${
                        selected
                          ? 'border-cyan-400 bg-cyan-950/35'
                          : 'border-white/10 bg-slate-900/60 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: v.primaryColor }}
                            />
                            <h3 className="font-tech text-sm font-bold text-white">{v.name}</h3>
                          </div>
                          <div className="text-[11px] text-cyan-300 uppercase font-medium">
                            {v.subtitle}
                          </div>
                        </div>

                        {unlocked ? (
                          <button
                            type="button"
                            data-testid={`select-vehicle-${v.id}`}
                            onClick={() => {
                              onSelectVehicle(v.id);
                              showToast(`Equipped ${v.name}`);
                            }}
                            className={`rounded-lg px-2.5 py-1 font-tech text-[11px] font-bold uppercase ${
                              selected
                                ? 'bg-cyan-400 text-slate-950'
                                : 'btn-secondary text-white'
                            }`}
                          >
                            {selected ? (
                              <span className="flex items-center gap-1">
                                <Check className="h-3 w-3" /> Selected
                              </span>
                            ) : (
                              'Select'
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            data-testid={`unlock-vehicle-${v.id}`}
                            onClick={() => {
                              onUnlockVehicle(v.id, v.unlockCost);
                              showToast(`Unlocked ${v.name}!`);
                            }}
                            className="btn-primary flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px]"
                          >
                            <Lock className="h-3 w-3" />
                            <span>{v.unlockCost}</span>
                          </button>
                        )}
                      </div>
                      <p className="mt-2 text-xs text-slate-400 leading-snug">{v.description}</p>
                    </div>
                  );
                })}
              </div>

              {/* Active Vehicle Stats & Upgrades */}
              <div className="rounded-2xl border border-white/10 bg-slate-900/75 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-tech text-sm font-bold text-white uppercase">
                    Performance & Tuning — {selectedVehicle.name}
                  </h3>
                  <span className="text-xs text-slate-400 uppercase">
                    Engine: {selectedVehicle.engineProfile}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5 mb-4">
                  {(
                    [
                      ['Top Speed', stats.speed, 'bg-orange-500'],
                      ['Acceleration', stats.acceleration, 'bg-amber-400'],
                      ['Handling', stats.handling, 'bg-emerald-400'],
                      ['Drift Boost', stats.drift, 'bg-cyan-400'],
                      ['Nitro Core', stats.nitro, 'bg-purple-400'],
                    ] as const
                  ).map(([label, val, barColor]) => (
                    <div key={label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-300">{label}</span>
                        <span className="font-tech font-bold text-white">{Math.round(val)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor} transition-all duration-300`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {(
                    [
                      ['engine', 'Engine', Zap],
                      ['drift', 'Drift', Sparkles],
                      ['nitro', 'Nitro', Coins],
                      ['armor', 'Armor', Shield],
                    ] as const
                  ).map(([key, label, Icon]) => {
                    const lvl = upgrades[key] ?? 0;
                    const maxed = lvl >= 5;
                    const cost = getUpgradeCost(lvl);
                    const canBuy = !maxed && save.coins >= cost;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={!canBuy}
                        data-testid={`upgrade-${key}`}
                        onClick={() => {
                          onUpgradeVehicle(selectedVehicle.id, key, cost);
                          showToast(`${label} Lv.${lvl + 1} installed!`);
                        }}
                        className="btn-secondary flex flex-col items-start rounded-xl p-2.5 text-left"
                      >
                        <div className="flex w-full items-center justify-between gap-1 text-xs font-bold text-white whitespace-nowrap">
                          <span className="flex items-center gap-1">
                            <Icon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                            {label}
                          </span>
                          <span className="text-[11px] text-amber-300">{lvl}/5</span>
                        </div>
                        <div className="mt-1.5 text-[11px] text-slate-300 whitespace-nowrap">
                          {maxed ? 'MAXED' : `${cost} Coins`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {DRIVERS.map((d) => {
                const unlocked = save.unlockedDrivers.includes(d.id);
                const selected = save.selectedDriverId === d.id;
                const canAfford = save.coins >= d.unlockCost;
                return (
                  <div
                    key={d.id}
                    data-testid={`driver-card-${d.id}`}
                    className={`rounded-xl border p-4 transition ${
                      selected
                        ? 'border-cyan-400 bg-cyan-950/35'
                        : 'border-white/10 bg-slate-900/60 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20"
                          style={{ backgroundColor: d.suitColor }}
                        >
                          <User className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-tech text-sm font-bold text-white">{d.name}</h3>
                          <div className="text-[11px] text-amber-300 uppercase">{d.title}</div>
                        </div>
                      </div>

                      {unlocked ? (
                        <button
                          type="button"
                          data-testid={`select-driver-${d.id}`}
                          onClick={() => {
                            onSelectDriver(d.id);
                            showToast(`Driver ${d.name.split(' ')[0]} ready!`);
                          }}
                          className={`rounded-lg px-2.5 py-1 font-tech text-[11px] font-bold uppercase ${
                            selected
                              ? 'bg-cyan-400 text-slate-950'
                              : 'btn-secondary text-white'
                          }`}
                        >
                          {selected ? 'Active' : 'Select'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          data-testid={`unlock-driver-${d.id}`}
                          onClick={() => {
                            onUnlockDriver(d.id, d.unlockCost);
                            showToast(`Recruited ${d.name}!`);
                          }}
                          className="btn-primary flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px]"
                        >
                          <Lock className="h-3 w-3" />
                          <span>{d.unlockCost}</span>
                        </button>
                      )}
                    </div>

                    <div className="mt-3 rounded-lg bg-slate-950/65 p-2.5 border border-white/10">
                      <div className="font-tech text-[11px] font-bold uppercase text-cyan-300">
                        Special (Q): {d.abilityName}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-300 leading-snug">{d.abilityDesc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
