import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp } from 'lucide-react';
import GlassCard from '@/components/ui/GlassCard';
import SectionSeparator from '@/components/ui/SectionSeparator';
import { fetchAiBriefing, AiBriefing } from '@/services/aiInsights';
import { motion } from 'framer-motion';
import { MoveUp, MoveDown } from 'lucide-react';
import cryptoApi, { CryptoApiService } from '../../services/cryptoApi';
import {
  Chart as ChartJS,
  BubbleController,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
  type Plugin,
} from "chart.js";
import { Bubble } from "react-chartjs-2";

ChartJS.register(
  BubbleController,
  LinearScale,
  PointElement,
  Tooltip
);
const bubbles = [
  {
    x: 145,
    y: 126,
    r: 57,
    percentage: 45,
    color: "#F99A30",
    symbol: "BTC",
  },
  {
    x: 88,
    y: 59,
    r: 44,
    percentage: 32,
    color: "#B843ED",
    symbol: "ETH",
  },
  {
    x: 38,
    y: 109,
    r: 32,
    percentage: 23,
    color: "#28D99B",
    symbol: "USDT",
  },
];

const data: ChartData<"bubble"> = {
  datasets: [
    {
      data: bubbles.map(({ x, y, r }) => ({ x, y, r })),
      backgroundColor: bubbles.map((bubble) => bubble.color),
      borderWidth: 0,
      hoverRadius: 0,
      hoverBorderWidth: 0,
    },
  ],
};

const bubbleDecoration: Plugin<"bubble"> = {
  id: "bubbleDecoration",

  beforeDatasetsDraw(chart) {
    const { ctx } = chart;
    const points = chart.getDatasetMeta(0).data;

    ctx.save();

    points.forEach((point, index) => {
      const { x, y } = point;
      const { r, color } = bubbles[index];

      // Outer ring
      ctx.beginPath();
      ctx.arc(x, y, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = `${color}80`;
      ctx.lineWidth = 1.2;

      // Glow effect
      ctx.shadowColor = color;
      ctx.shadowBlur = 7;

      ctx.stroke();
    });

    ctx.restore();
  },

  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const points = chart.getDatasetMeta(0).data;

    ctx.save();

    points.forEach((point, index) => {
      const { percentage, r } = bubbles[index];

      ctx.font = `600 ${r >= 40 ? 16 : 13}px Arial`;
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.fillText(
        `${percentage}%`,
        point.x,
        point.y
      );
    });

    ctx.restore();
  },
};

const options: ChartOptions<"bubble"> = {
  responsive: true,
  maintainAspectRatio: false,

  layout: {
    autoPadding: false,
    padding: 0,
  },

  animation: {
    duration: 600,
  },

  scales: {
    x: {
      display: false,
      min: 0,
      max: 224,
    },
    y: {
      display: false,
      min: 0,
      max: 202,
      reverse: true,
    },
  },

  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      enabled: true,
      displayColors: false,
      backgroundColor: "#30303A",
      padding: 12,
      cornerRadius: 8,
      callbacks: {
        title: (items) =>
          bubbles[items[0].dataIndex].symbol,
        label: (item) =>
          `Allocation: ${bubbles[item.dataIndex].percentage}%`,
      },
    },
  },
};

const CACHE_STORAGE_KEY = 'ai-briefing-cache-v1';
const BRIEFING_TTL_MS = 60 * 60 * 1000; // Adjust to 24 * 60 * 60 * 1000 for daily refresh cadence
const RETRY_INTERVAL_MS = 2 * 60 * 1000;

interface CachedBriefing {
  data: AiBriefing;
  fetchedAt: number;
}
interface TrendingCoin {
  item: {
    id: string;
    name: string;
    symbol: string;
    small: string;
    market_cap_rank: number;
    price_btc: number;
  };
}

const WalletBalance: React.FC = () => {
  const [briefing, setBriefing] = useState<AiBriefing | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trendingCoins, setTrendingCoins] = useState<TrendingCoin[]>([]);

  const retryTimeoutRef = useRef<number>();
  const refreshTimeoutRef = useRef<number>();
  const fetchLatestRef = useRef<() => void>();
  const hasMountedRef = useRef(false);
  const briefingRef = useRef<AiBriefing | null>(null);

  const clearTimer = useCallback((timerRef: React.MutableRefObject<number | undefined>) => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }
  }, []);

  const persistBriefing = useCallback((data: AiBriefing, fetchedAt: number) => {
    setBriefing(data);
    briefingRef.current = data;
    setLastFetchedAt(fetchedAt);
    setError(null);
    if (typeof window !== 'undefined') {
      const payload: CachedBriefing = { data, fetchedAt };
      window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(payload));
    }
  }, []);

  const scheduleRefresh = useCallback(
    (delay: number) => {
      clearTimer(refreshTimeoutRef);
      refreshTimeoutRef.current = window.setTimeout(() => {
        fetchLatestRef.current?.();
      }, delay);
    },
    [clearTimer]
  );

  const scheduleRetry = useCallback(() => {
    clearTimer(retryTimeoutRef);
    retryTimeoutRef.current = window.setTimeout(() => {
      fetchLatestRef.current?.();
    }, RETRY_INTERVAL_MS);
  }, [clearTimer]);

  const fetchLatest = useCallback(async () => {
    clearTimer(retryTimeoutRef);
    clearTimer(refreshTimeoutRef);
    setIsLoading(!briefingRef.current);
    try {
      const latest = await fetchAiBriefing();
      if (latest.isFallback) {
        throw new Error('fallback');
      }

      const timestamp = Date.now();
      persistBriefing(latest, timestamp);
      setIsLoading(false);
      scheduleRefresh(BRIEFING_TTL_MS);
    } catch (err) {
      if (!briefingRef.current) {
        setIsLoading(false);
      }
      setError('We hit the API rate limit (429). ☕ Please give it about 10 minutes and try again.');
      scheduleRetry();
    }
  }, [persistBriefing, scheduleRefresh, scheduleRetry, clearTimer]);

  useEffect(() => {
    fetchLatestRef.current = fetchLatest;
  }, [fetchLatest]);

  useEffect(() => {
    briefingRef.current = briefing;
  }, [briefing]);

  useEffect(() => {
    if (hasMountedRef.current) {
      return;
    }
    hasMountedRef.current = true;

    const loadFromCache = () => {
      if (typeof window === 'undefined') {
        return;
      }
      const cachedRaw = window.localStorage.getItem(CACHE_STORAGE_KEY);
      if (!cachedRaw) {
        return;
      }

      try {
        const cached: CachedBriefing = JSON.parse(cachedRaw);
        if (!cached?.data?.facts || typeof cached.fetchedAt !== 'number') {
          return;
        }

        persistBriefing(cached.data, cached.fetchedAt);
        const age = Date.now() - cached.fetchedAt;
        if (age < BRIEFING_TTL_MS) {
          scheduleRefresh(BRIEFING_TTL_MS - age);
        } else {
          fetchLatestRef.current?.();
        }
      } catch (e) {
        console.warn('Failed to parse AI briefing cache', e);
      }
    };

    loadFromCache();

    if (!briefingRef.current) {
      fetchLatestRef.current?.();
    }

    return () => {
      clearTimer(retryTimeoutRef);
      clearTimer(refreshTimeoutRef);
    };
  }, [persistBriefing, scheduleRefresh, clearTimer]);

  const lastUpdatedLabel = useMemo(() => {
    if (!lastFetchedAt) return '—';
    return new Date(lastFetchedAt).toLocaleTimeString();
  }, [lastFetchedAt]);

  const formatUsd = useCallback((value: number, decimals = 0) => {
    if (!Number.isFinite(value)) return 'N/A';
    return `$${value.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  }, []);

  const formatPercent = useCallback((value: number) => {
    if (!Number.isFinite(value)) return 'N/A';
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
  }, []);

  useEffect(() => {
      const fetchTrendingCoins = async () => {
        try {
          const coins = await cryptoApi.getTrendingCoins();
          setTrendingCoins(coins);
        } catch (error) {
          console.error('Failed to fetch trending coins', error);
        } finally {
        }
      };
  
      fetchTrendingCoins();
    }, []);

  const renderContent = () => {
    if (!briefing) {
      return null;
    }

    const { narrative, facts } = briefing;
    const { market, gainers, losers, notableMove } = facts;

    return (
      <div className="flex space-y-4">
        

        <div className="grid gap-4 md:grid-cols-2">
          <GlassCard className="p-5 space-y-3 hover:translate-y-0 hover:scale-100">
            <p className="text-sm uppercase tracking-wide text-text-tertiary">Market Stats</p>
            <ul className="space-y-2 text-sm text-text-secondary">
              <li className="flex items-center justify-between">
                <span>Total Market Cap</span>
                <span>{formatUsd(market.totalMarketCapUsd, 0)}</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Market Cap Change (24h)</span>
                <span>{formatPercent(market.marketCapChangePct)}</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Total Volume (24h)</span>
                <span>{formatUsd(market.totalVolumeUsd, 0)}</span>
              </li>
              <li className="flex items-center justify-between">
                <span>BTC Dominance</span>
                <span>{market.btcDominancePct.toFixed(1)}%</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Advancers vs Decliners</span>
                <span>
                  {market.advancing} / {market.declining}
                </span>
              </li>
            </ul>
          </GlassCard>

          <GlassCard className="p-5 space-y-3 hover:translate-y-0 hover:scale-100">
            <p className="text-sm uppercase tracking-wide text-text-tertiary">Top Movers</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-crypto-green">
                  Gainers
                </p>
                <ul className="space-y-1 text-sm text-text-secondary">
                  {gainers.length ? (
                    gainers.map((mover) => (
                      <li key={`gainer-${mover.symbol}`} className="flex items-center justify-between">
                        <span>
                          {mover.name} <span className="text-text-muted">({mover.symbol})</span>
                        </span>
                        <span className="font-semibold text-crypto-green">
                          {formatPercent(mover.change24h)}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li className="text-text-muted">No gainers available</li>
                  )}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-crypto-red">
                  Losers
                </p>
                <ul className="space-y-1 text-sm text-text-secondary">
                  {losers.length ? (
                    losers.map((mover) => (
                      <li key={`loser-${mover.symbol}`} className="flex items-center justify-between">
                        <span>
                          {mover.name} <span className="text-text-muted">({mover.symbol})</span>
                        </span>
                        <span className="font-semibold text-crypto-red">
                          {formatPercent(mover.change24h)}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li className="text-text-muted">No losers available</li>
                  )}
                </ul>
              </div>
            </div>
          </GlassCard>
        </div>

        {notableMove && (
          <GlassCard className="p-5 space-y-2 hover:translate-y-0 hover:scale-100">
            <p className="text-sm uppercase tracking-wide text-text-tertiary">Risk Watch</p>
            <p className="text-base text-text-secondary leading-relaxed">
              {notableMove.name} ({notableMove.symbol}) is posting the sharpest swing at{' '}
              {formatPercent(notableMove.change24h)}. Monitor correlated assets for spillover moves.
            </p>
          </GlassCard>
        )}
      </div>
    );
  };

  return (
    <GlassCard className="p-6 w-full" elevated>
        <div className='flex space-x-5'>
            <div className="space-y-6">
                <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
                    <div>
                        <h2 className="text-xl font-semibold text-text-primary">Wallet</h2>
                    </div>

                    <p className="text-xs text-text-muted">3 Currencies</p>

                </div>
                
                <div className='flex'>
                    <div className="space-y-4">
                        {trendingCoins.map((coin) => (
                            <motion.div
                            key={coin.item.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.5 }}
                            className="grid grid-cols-3 items-center space-x-4 p-2 rounded-lg hover:bg-white/5"
                            >
                            <div className='flex'>
                                <img src={coin.item.small} alt={coin.item.name} className="w-10 h-10 rounded-full mr-4" />
                                <div className="flex-1">
                                    <p className="font-bold text-text-primary">{coin.item.name}</p>
                                    <p className="text-sm text-text-tertiary">{coin.item.symbol.toUpperCase()}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-center">
                                <MoveUp />
                                <p className="text-sm text-text-tertiary">2.36%</p>
                            </div>
                            </motion.div>
                        ))}
                    </div>
                    <div className="relative h-[202px] w-[224px] shrink-0">
                        <Bubble
                            data={data}
                            options={options}
                            plugins={[bubbleDecoration]}
                            role="img"
                            aria-label="Wallet allocation: Bitcoin 45%, Ethereum 32%, Tether 23%"
                        />

                    </div>
                </div>
            </div>
            <div style={{width: 1, backgroundColor: 'white', height: '100%'}}></div>
            <div className='flex flex-col w-1/2'>
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h2 className="text-xl font-semibold text-text-primary">Balance</h2>
                    </div>

                    <p className="text-xs text-text-muted">2.36%</p>
                </div>
                <div className='mt-4'>
                    <h1 style={{fontSize: '30px', fontWeight: 'bolder'}}>USD 12.243,55</h1>
                </div>
                <div className="flex items-center divide-x divide-[#35353f] rounded-lg bg-[#1e1e24] py-3 mt-auto">
                    {/* Income */}
                    <div className="flex flex-1 flex-col gap-3 px-6">
                        <div className="flex items-center gap-3">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-cyan-400/10">
                            <ArrowDown
                                size={14}
                                className="text-cyan-400 drop-shadow-[0_0_5px_#22d3ee]"
                            />
                        </div>

                        <span className="text-sm font-medium text-gray-400">
                            Income
                        </span>
                        </div>

                        <span className="whitespace-nowrap text-lg font-semibold tracking-tight text-white">
                        USD 12.356
                        </span>
                    </div>

                    {/* Expenses */}
                    <div className="flex flex-1 flex-col gap-3 px-6">
                        <div className="flex items-center gap-3">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-pink-500/10">
                            <ArrowUp
                            size={14}
                            className="text-pink-500 drop-shadow-[0_0_5px_#ec4899]"
                            />
                        </div>

                        <span className="text-sm font-medium text-gray-400">
                            Expenses
                        </span>
                        </div>

                        <span className="whitespace-nowrap text-lg font-semibold tracking-tight text-white">
                        USD 12.345
                        </span>
                    </div>
                    </div>
            </div>
        </div>
      

    </GlassCard>
  );
};

export default WalletBalance;
