import React, { useEffect } from 'react';
import { Play, Plug, X } from 'lucide-react';
import type { ImageItem } from '@shared/types/media';
import { Badge } from '@renderer/components/Badge/Badge';
import { Button } from '@renderer/components/Button/Button';
import { useProjectStore } from '@renderer/features/project/state/useProjectStore';
import { usePluginStore } from '../state/usePluginStore';
import styles from './PluginManagerModal.module.css';

interface PluginManagerModalProps {
  selectedImages: ImageItem[];
}

export const PluginManagerModal: React.FC<PluginManagerModalProps> = ({ selectedImages }) => {
  const activeModal = useProjectStore((s) => s.activeModal);
  const setActiveModal = useProjectStore((s) => s.setActiveModal);

  const plugins = usePluginStore((s) => s.plugins);
  const isLoaded = usePluginStore((s) => s.isLoaded);
  const lastResult = usePluginStore((s) => s.lastResult);
  const activeProgress = usePluginStore((s) => s.activeProgress);
  const loadPlugins = usePluginStore((s) => s.loadPlugins);
  const togglePlugin = usePluginStore((s) => s.togglePlugin);
  const runPlugin = usePluginStore((s) => s.runPlugin);

  useEffect(() => {
    if (activeModal === 'plugins' && !isLoaded) {
      loadPlugins();
    }
  }, [activeModal, isLoaded, loadPlugins]);

  if (activeModal !== 'plugins') return null;

  return (
    <div className={styles.backdrop} onClick={() => setActiveModal(null)}>
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.title}>
            <Plug size={16} />
            <span>Plugin Host &amp; Processing Nodes</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setActiveModal(null)}>
            <X size={16} />
          </Button>
        </div>

        <div className={styles.list}>
          {plugins.map((plugin) => (
            <div key={plugin.id} className={styles.card}>
              <div className={styles.cardMain}>
                <div className={styles.cardTitleRow}>
                  <span>{plugin.name}</span>
                  <Badge tone="accent">{plugin.capability.toUpperCase()}</Badge>
                  <Badge tone={plugin.enabled ? 'success' : 'neutral'}>
                    {plugin.enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>
                <p className={styles.desc}>{plugin.description}</p>
                <div className={styles.meta}>
                  <span>v{plugin.version}</span>
                  <span>Runtime: {plugin.runtime}</span>
                  <span>Author: {plugin.author}</span>
                </div>
              </div>

              <div className={styles.cardActions}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => togglePlugin(plugin.id, !plugin.enabled)}
                >
                  {plugin.enabled ? 'Disable' : 'Enable'}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!plugin.enabled}
                  onClick={() =>
                    runPlugin({
                      pluginId: plugin.id,
                      assetIds: selectedImages.map((img) => img.id),
                      assetPaths: selectedImages.map((img) => img.path),
                      params: {},
                    })
                  }
                >
                  <Play size={12} fill="currentColor" />
                  <span>Run</span>
                </Button>
              </div>
            </div>
          ))}
        </div>

        {(activeProgress || lastResult) && (
          <div className={styles.footerNotice}>
            {activeProgress
              ? `${activeProgress.stage} (${activeProgress.progress}%)`
              : lastResult?.summary}
          </div>
        )}
      </div>
    </div>
  );
};
