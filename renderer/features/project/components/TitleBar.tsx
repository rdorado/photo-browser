import React, { useRef } from 'react';
import {
  FolderOpen,
  Grid3X3,
  LayoutGrid,
  List,
  Minus,
  Moon,
  Play,
  Plug,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Workflow,
  X,
} from 'lucide-react';
import { Button } from '@renderer/components/Button/Button';
import { getDesktopBridge } from '@renderer/services/platform/desktopBridge';
import { useThemeStore } from '@renderer/stores/useThemeStore';
import { useProjectStore } from '../state/useProjectStore';
import { useRasterStore } from '@renderer/features/raster/state/useRasterStore';
import styles from './TitleBar.module.css';

interface TitleBarProps {
  filteredCount: number;
  firstFilteredId: string | null;
}

export const TitleBar: React.FC<TitleBarProps> = ({ filteredCount, firstFilteredId }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const workspacePath = useProjectStore((s) => s.workspacePath);
  const loadServerFolder = useProjectStore((s) => s.loadServerFolder);
  const openNativeOrBrowserFolder = useProjectStore((s) => s.openNativeOrBrowserFolder);
  const importBrowserFiles = useProjectStore((s) => s.importBrowserFiles);
  const setActiveModal = useProjectStore((s) => s.setActiveModal);

  const selectedFolder = useRasterStore((s) => s.selectedFolder);
  const viewMode = useRasterStore((s) => s.viewMode);
  const setViewMode = useRasterStore((s) => s.setViewMode);
  const searchQuery = useRasterStore((s) => s.searchQuery);
  const setSearchQuery = useRasterStore((s) => s.setSearchQuery);
  const showFilterBar = useRasterStore((s) => s.showFilterBar);
  const toggleFilterBar = useRasterStore((s) => s.toggleFilterBar);
  const startSlideshow = useRasterStore((s) => s.startSlideshow);

  const bridge = getDesktopBridge();
  const displayFolder = selectedFolder === 'ALL' ? workspacePath : selectedFolder;

  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      importBrowserFiles(e.target.files);
    }
    e.target.value = '';
  };

  return (
    <header className={styles.header}>
      <div className={styles.windowBar}>
        <div className={`${styles.brandGroup} ${styles.noDrag}`}>
          <div className={styles.trafficLights}>
            <button
              type="button"
              id="titlebar-close-btn"
              title="Close Window"
              onClick={() => bridge.windowControls.close()}
              className={`${styles.windowDot} ${styles.closeDot}`}
            >
              <X size={8} className={styles.windowDotIcon} />
            </button>
            <button
              type="button"
              id="titlebar-min-btn"
              title="Minimize Window"
              onClick={() => bridge.windowControls.minimize()}
              className={`${styles.windowDot} ${styles.minDot}`}
            >
              <Minus size={8} className={styles.windowDotIcon} />
            </button>
            <button
              type="button"
              id="titlebar-max-btn"
              title="Maximize Window"
              onClick={() => bridge.windowControls.toggleMaximize()}
              className={`${styles.windowDot} ${styles.maxDot}`}
            >
              <Square size={7} className={styles.windowDotIcon} />
            </button>
          </div>

          <div className={styles.appTitle}>
            <Sparkles size={14} className={styles.brandIcon} />
            <span>Local Image Browser</span>
          </div>
        </div>

        <div className={styles.pathChip} title={displayFolder}>
          <FolderOpen size={12} />
          <span className={styles.pathLabel}>{displayFolder || 'Workspace'}</span>
        </div>

        <div className={`${styles.chromeActions} ${styles.noDrag}`}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveModal('graph')}
            title="Processing Graph Pipeline"
          >
            <Workflow size={13} />
            <span>Pipeline</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveModal('plugins')}
            title="Manage Processing Plugins"
          >
            <Plug size={13} />
            <span>Plugins</span>
          </Button>
          <Button
            id="theme-toggle-btn"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            title="Toggle Light / Dark Theme"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </Button>
        </div>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.leftGroup}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFolderChange}
            {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
            multiple
            className={styles.hiddenFileInput}
          />

          <Button
            id="open-local-folder-btn"
            variant="primary"
            onClick={() => openNativeOrBrowserFolder(() => fileInputRef.current?.click())}
            title="Open a local directory"
          >
            <FolderOpen size={15} />
            <span>Open Local Folder</span>
          </Button>

          <Button
            id="sample-gallery-btn"
            variant="secondary"
            onClick={() => loadServerFolder('./public/sample_images')}
            title="Load built-in sample photo gallery"
          >
            <Sparkles size={14} />
            <span>Sample Gallery</span>
          </Button>
        </div>

        <div className={styles.searchWrap}>
          <Search size={14} className={styles.searchIcon} />
          <input
            id="image-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search images by name, tag, EXIF camera..."
            className={styles.searchInput}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className={styles.searchClearBtn}
              title="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className={styles.rightGroup}>
          <Button
            id="filter-toggle-btn"
            variant={showFilterBar ? 'active' : 'secondary'}
            onClick={toggleFilterBar}
            title="Toggle Filter Options"
          >
            <SlidersHorizontal size={14} />
            <span>Filters</span>
          </Button>

          <div className={styles.viewSwitcher} role="group" aria-label="View mode">
            <button
              type="button"
              id="view-grid-btn"
              onClick={() => setViewMode('grid')}
              className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
              title="Grid View"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              id="view-masonry-btn"
              onClick={() => setViewMode('masonry')}
              className={`${styles.viewBtn} ${viewMode === 'masonry' ? styles.viewBtnActive : ''}`}
              title="Masonry View"
            >
              <Grid3X3 size={14} />
            </button>
            <button
              type="button"
              id="view-list-btn"
              onClick={() => setViewMode('list')}
              className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
              title="Detailed List View"
            >
              <List size={14} />
            </button>
          </div>

          <Button
            id="start-slideshow-btn"
            variant="success"
            disabled={filteredCount === 0 || !firstFilteredId}
            onClick={() => firstFilteredId && startSlideshow(firstFilteredId)}
            title="Start Fullscreen Slideshow"
          >
            <Play size={13} fill="currentColor" />
            <span>Slideshow</span>
          </Button>
        </div>
      </div>
    </header>
  );
};
