import React, { useMemo } from 'react';
import {
  ChevronLeft,
  Folder,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Star,
  Tag,
} from 'lucide-react';
import { Button } from '@renderer/components/Button/Button';
import { TreeView, type TreeItemNode } from '@renderer/components/TreeView/TreeView';
import { useProjectStore } from '../state/useProjectStore';
import { useRasterStore } from '@renderer/features/raster/state/useRasterStore';
import styles from './FolderExplorer.module.css';

interface FolderExplorerProps {
  folders: Array<{ name: string; count: number }>;
  allTags: string[];
  favoriteCount: number;
  totalImageCount: number;
}

export const FolderExplorer: React.FC<FolderExplorerProps> = ({
  folders,
  allTags,
  favoriteCount,
  totalImageCount,
}) => {
  const isCollapsed = useProjectStore((s) => s.isSidebarCollapsed);
  const toggleSidebar = useProjectStore((s) => s.toggleSidebar);

  const selectedFolder = useRasterStore((s) => s.selectedFolder);
  const setSelectedFolder = useRasterStore((s) => s.setSelectedFolder);
  const favoritesOnly = useRasterStore((s) => s.filterState.favoritesOnly);
  const setFilterState = useRasterStore((s) => s.setFilterState);
  const activeTag = useRasterStore((s) => s.activeTag);
  const setActiveTag = useRasterStore((s) => s.setActiveTag);

  const treeNodes: TreeItemNode[] = useMemo(
    () =>
      folders.map((folder) => ({
        id: folder.name,
        label: folder.name,
        count: folder.count,
        icon: <Folder size={14} className={styles.amberIcon} />,
        activeIcon: <FolderOpen size={14} />,
      })),
    [folders]
  );

  const handleSelectAllImages = () => {
    setFilterState({ favoritesOnly: false });
    setActiveTag('');
    setSelectedFolder('ALL');
  };

  if (isCollapsed) {
    return (
      <aside className={styles.collapsed}>
        <Button variant="ghost" size="icon" onClick={toggleSidebar} title="Expand Explorer">
          <FolderOpen size={16} className={styles.amberIcon} />
        </Button>
        <Button
          variant={selectedFolder === 'ALL' && !favoritesOnly ? 'active' : 'ghost'}
          size="icon"
          onClick={handleSelectAllImages}
          title="All Images"
        >
          <ImageIcon size={15} />
        </Button>
        <Button
          variant={favoritesOnly ? 'active' : 'ghost'}
          size="icon"
          onClick={() => setFilterState((prev) => ({ ...prev, favoritesOnly: !prev.favoritesOnly }))}
          title="Favorites"
        >
          <Star size={15} />
        </Button>
      </aside>
    );
  }

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <HardDrive size={14} className={styles.accentIcon} />
          <span>Explorer</span>
        </div>
        <Button variant="ghost" size="icon" onClick={toggleSidebar} title="Collapse Explorer">
          <ChevronLeft size={14} />
        </Button>
      </div>

      <div className={styles.scrollArea}>
        <div>
          <div className={styles.sectionHeader}>
            <span>Quick Access</span>
          </div>

          <button
            type="button"
            onClick={handleSelectAllImages}
            className={`${styles.quickBtn} ${
              selectedFolder === 'ALL' && !favoritesOnly && !activeTag ? styles.quickBtnActive : ''
            }`}
          >
            <span className={styles.quickBtnMain}>
              <ImageIcon size={14} />
              <span>All Images</span>
            </span>
            <span className={styles.monoCount}>{totalImageCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFilterState({ favoritesOnly: !favoritesOnly });
              setActiveTag('');
            }}
            className={`${styles.quickBtn} ${favoritesOnly ? styles.quickBtnFavActive : ''}`}
          >
            <span className={styles.quickBtnMain}>
              <Star size={14} fill={favoriteCount > 0 ? 'currentColor' : 'none'} />
              <span>Favorites</span>
            </span>
            <span className={styles.monoCount}>{favoriteCount}</span>
          </button>
        </div>

        <div>
          <div className={styles.sectionHeader}>
            <span>Folder Tree</span>
            <span className={styles.subCount}>{folders.length} subfolders</span>
          </div>

          {treeNodes.length === 0 ? (
            <div className={styles.emptyHint}>No subfolders detected</div>
          ) : (
            <TreeView
              nodes={treeNodes}
              selectedId={!favoritesOnly && !activeTag ? selectedFolder : ''}
              onSelect={(folderName) => {
                setFilterState({ favoritesOnly: false });
                setActiveTag('');
                setSelectedFolder(folderName);
              }}
            />
          )}
        </div>

        {allTags.length > 0 && (
          <div>
            <div className={styles.sectionHeader}>
              <span>Categories &amp; Tags</span>
            </div>
            <div className={styles.tagsWrap}>
              {allTags.map((tag) => {
                const isActive = activeTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      setFilterState({ favoritesOnly: false });
                      setActiveTag(isActive ? '' : tag);
                    }}
                    className={`${styles.tagBtn} ${isActive ? styles.tagBtnActive : ''}`}
                  >
                    <Tag size={10} />
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
