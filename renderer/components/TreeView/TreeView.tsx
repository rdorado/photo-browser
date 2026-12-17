import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import styles from './TreeView.module.css';

export interface TreeItemNode {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
  activeIcon?: React.ReactNode;
  children?: TreeItemNode[];
}

interface TreeViewProps {
  nodes: TreeItemNode[];
  selectedId: string;
  onSelect: (id: string) => void;
  defaultExpanded?: boolean;
}

interface TreeRowProps {
  node: TreeItemNode;
  selectedId: string;
  onSelect: (id: string) => void;
  defaultExpanded: boolean;
}

const TreeRow: React.FC<TreeRowProps> = ({ node, selectedId, onSelect, defaultExpanded }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const hasChildren = Boolean(node.children && node.children.length > 0);
  const isSelected = selectedId === node.id;

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (hasChildren) {
            setExpanded((prev) => !prev);
          }
          onSelect(node.id);
        }}
        className={`${styles.row} ${isSelected ? styles.rowSelected : ''}`.trim()}
      >
        <span className={styles.rowMain}>
          {hasChildren && (
            <span className={styles.chevron}>
              {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </span>
          )}
          {isSelected && node.activeIcon ? node.activeIcon : node.icon}
          <span className={styles.label}>{node.label}</span>
        </span>
        {typeof node.count === 'number' && <span className={styles.count}>{node.count}</span>}
      </button>

      {hasChildren && expanded && (
        <div className={styles.children}>
          {node.children!.map((child) => (
            <TreeRow
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelect={onSelect}
              defaultExpanded={defaultExpanded}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const TreeView: React.FC<TreeViewProps> = ({
  nodes,
  selectedId,
  onSelect,
  defaultExpanded = true,
}) => {
  return (
    <div className={styles.treeList} role="tree">
      {nodes.map((node) => (
        <TreeRow
          key={node.id}
          node={node}
          selectedId={selectedId}
          onSelect={onSelect}
          defaultExpanded={defaultExpanded}
        />
      ))}
    </div>
  );
};
