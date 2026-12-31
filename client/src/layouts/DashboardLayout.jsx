import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import styled from 'styled-components';
import { Sidebar } from '../components/Sidebar';
import { Topbar } from '../components/Topbar';
import { CommandPalette } from '../components/CommandPalette';

const Shell = styled.div`
  min-height: 100vh;
  background: var(--brand-bg);
  display: flex;
`;

const MainColumn = styled.div`
  flex: 1;
  min-width: 0;
  margin-left: var(--sidebar-width);
  display: flex;
  flex-direction: column;

  @media (max-width: 900px) {
    margin-left: 0;
  }
`;

const Content = styled.main`
  flex: 1;
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 28px;

  @media (max-width: 768px) {
    padding: 18px 16px 32px;
  }
`;

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <Shell>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <MainColumn>
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        <Content className="animate-fade-in">
          <Outlet />
        </Content>
      </MainColumn>
      <CommandPalette />
    </Shell>
  );
}

export default DashboardLayout;
