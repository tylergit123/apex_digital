import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Wallet,
  BarChart3,
  Home,
  Github,
  Star,
  GitFork,
  Search,
  Bell,
  ChevronDown,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
import GlassCard from '../ui/GlassCard';
import Icon from '../ui/Icon';
import SectionSeparator from '../ui/SectionSeparator';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  userName?: string;
  avatarUrl?: string;
  notificationCount?: number;
  onSearch?: (value: string) => void;
  onNotifications?: () => void;
  onProfile?: () => void;
  onSettings?: () => void;
  onLogout?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  userName = "John Doe",
  avatarUrl,
  notificationCount = 1,
  onSearch,
  onNotifications,
  onProfile,
  onSettings,
  onLogout,
}) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'markets', label: 'Markets', icon: TrendingUp },
    // Portfolio temporarily hidden until the MVP is ready to ship
    // { id: 'portfolio', label: 'Portfolio', icon: Wallet },
    { id: 'exchange', label: 'Exchange', icon: BarChart3 },
    { id: 'wallet', label: 'Wallet', icon: Search },
    // { id: 'settings', label: 'Market', icon: Settings },
  ];
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0])
    .join("")
    .toUpperCase();

  return (
    <div className="p-6 flex">
      <div className="flex w-full items-center">
        {/* Logo */}
        <div className="flex items-center space-x-3">
          {/* <div className="w-12 h-12 rounded-xl bg-gradient-crypto flex items-center justify-center shadow-lg">
            <TrendingUp className="w-7 h-7 text-white" strokeWidth={2.5} />
          </div> */}
          <div>
            <h1 className="text-xl font-bold text-text-primary">Apex Digital</h1>
            {/* <p className="text-text-muted text-sm font-medium">AI-Powered Money Maker</p> */}
          </div>
        </div>

        {/* <SectionSeparator variant="line" spacing="sm" /> */}

        {/* Navigation */}
        <nav className="flex ml-60">
          {menuItems.map((item) => {
            const isActive = activeTab === item.id;

            return (
              <motion.button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`
                  w-full flex items-center space-x-9 px-4 py-3.5 rounded-xl 
                  transition-all duration-200 font-medium
                  ${isActive
                    ? 'bg-primary-500/20 text-primary-400 shadow-lg border border-primary-500/30 shadow-primary-500/20'
                    : 'text-text-tertiary hover:text-text-primary hover:bg-glass-white/30 border border-transparent'
                  }
                `}
                whileHover={{ x: isActive ? 0 : 3 }}
                whileTap={{ scale: 0.98 }}
              >
                {/* <div className={`p-1.5 rounded-lg transition-all duration-200 ${
                  isActive 
                    ? 'bg-primary-500/30 shadow-sm' 
                    : 'bg-glass-white/20'
                }`}>
                  <Icon 
                    icon={item.icon} 
                    size="sm" 
                    className={isActive ? 'text-primary-300' : 'text-text-tertiary'}
                    strokeWidth={2}
                  />
                </div> */}
                <span className={`transition-colors duration-200 ${isActive ? 'text-primary-300' : ''
                  }`}>
                  {item.label}
                </span>
              </motion.button>
            );
          })}
        </nav>

        {/* <div className="mt-8">
          <SectionSeparator variant="line" spacing="sm" />
          <div className="mt-4 space-y-3">
            <a
              href="https://github.com/ktwu01/crypto-dashboard/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center px-4 py-3 rounded-xl border border-glass-border/60 bg-glass-white/20 text-sm text-text-secondary hover:bg-primary-500/20 hover:text-primary-200 transition-all duration-200 space-x-2"
            >
              <Github className="w-4 h-4" />
              <span>GitHub Repo</span>
            </a>
            <div className="flex items-center justify-center px-4 py-3 rounded-xl border border-glass-border/60 bg-glass-white/10 text-sm text-text-secondary space-x-3">
              <a
                href="https://github.com/ktwu01/crypto-dashboard/stargazers"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center space-x-2 hover:text-primary-200 transition-colors duration-200"
              >
                <Star className="w-4 h-4" />
                <span>Star</span>
              </a>
              <span className="text-text-muted">|</span>
              <a
                href="https://github.com/ktwu01/crypto-dashboard/fork"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center space-x-2 hover:text-primary-200 transition-colors duration-200"
              >
                <GitFork className="w-4 h-4" />
                <span>Fork</span>
              </a>
            </div>
          </div>
        </div> */}

        <div className="relative w-full min-w-0 max-w-[190px] ml-auto">
          <input
            type="search"
            value={search}
            aria-label="Search"
            placeholder="Search"
            onChange={(e) => {
              setSearch(e.target.value);
              onSearch?.(e.target.value);
            }}
            className="h-9 w-full rounded-full border border-transparent bg-[#252832] pl-5 pr-10 text-sm text-white outline-none transition-colors placeholder:text-[#717586] focus:border-blue-500/50"
          />

          <Search
            size={17}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-300"
          />
        </div>

        {/* Notifications */}
        <button
          type="button"
          aria-label={`Notifications (${notificationCount})`}
          onClick={onNotifications}
          className="relative shrink-0 cursor-pointer text-gray-300 transition-colors mx-3 hover:text-white"
        >
          <Bell size={21} strokeWidth={1.8} />

          {notificationCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-[#15161c] bg-blue-500 shadow-[0_0_6px_#3b82f6]" />
          )}
        </button>

        {/* User profile */}
        <div ref={dropdownRef} className="relative shrink-0">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-label="Toggle profile menu"
            onClick={() => setIsOpen((prev) => !prev)}
            className="flex cursor-pointer items-center gap-3"
          >
            <span className="hidden whitespace-nowrap text-sm font-medium text-white sm:block">
              {userName}
            </span>

            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={userName}
                className="size-9 rounded-full object-cover"
              />
            ) : (
              <div className="flex size-9 items-center justify-center rounded-full bg-amber-800 text-sm font-semibold text-white">
                {initials}
              </div>
            )}

            <ChevronDown
              size={17}
              className={`text-gray-300 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
                }`}
            />
          </button>

          {/* Profile dropdown */}
          {isOpen && (
            <div className="absolute right-0 top-full z-50 mt-3 w-48 overflow-hidden rounded-xl border border-[#353540] bg-[#252832] shadow-xl">
              <div className="border-b border-[#353540] px-4 py-3">
                <p className="text-sm font-semibold text-white">
                  {userName}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  My account
                </p>
              </div>

              <div className="p-1.5">
                {menuItems.map(({ label, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      // action?.();
                      setIsOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-gray-300 transition-colors hover:bg-white/5 hover:text-white"
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
