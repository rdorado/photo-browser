import React from 'react';
import styles from './WorkbenchLayout.module.css';

interface WorkbenchLayoutProps {
  header: React.ReactNode;
  subHeader?: React.ReactNode;
  sidebar: React.ReactNode;
  main: React.ReactNode;
  inspector?: React.ReactNode;
  floating?: React.ReactNode;
  footer: React.ReactNode;
  modals?: React.ReactNode;
}

export const WorkbenchLayout: React.FC<WorkbenchLayoutProps> = ({
  header,
  subHeader,
  sidebar,
  main,
  inspector,
  floating,
  footer,
  modals,
}) => {
  return (
    <div className={styles.workbench}>
      {header}
      {subHeader}
      <div className={styles.body}>
        {sidebar}
        {main}
        {inspector}
      </div>
      {floating}
      {footer}
      {modals}
    </div>
  );
};
