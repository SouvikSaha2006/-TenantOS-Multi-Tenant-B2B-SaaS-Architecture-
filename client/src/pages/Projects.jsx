import React, { useCallback, useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from '../services/projectService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PERMISSIONS, getRoleLabel } from '../utils/permissions';
import { useToast } from '../components/Toast';
import { Badge } from '../components/Badge';
import { ProjectModal } from '../components/ProjectModal';
import { ProtectedElement } from '../components/ProtectedElement';
import {
  IconEdit,
  IconFolder,
  IconGrid,
  IconList,
  IconLock,
  IconPlus,
  IconSearch,
  IconTrash,
} from '../components/Icons';

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
`;

const SearchWrap = styled.div`
  position: relative;
  flex: 1;
  min-width: 220px;
  max-width: 360px;

  svg {
    position: absolute;
    left: 12px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--brand-muted);
    pointer-events: none;
  }

  input {
    padding-left: 36px;
  }
`;

const RightTools = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

const FilterBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const FilterPill = styled.button`
  padding: 6px 13px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid
    ${({ $active }) => ($active ? 'var(--brand-primary)' : 'var(--brand-border)')};
  background: ${({ $active }) => ($active ? 'var(--brand-primary-soft)' : '#ffffff')};
  color: ${({ $active }) => ($active ? 'var(--brand-primary-dark)' : 'var(--brand-muted)')};
  transition: all 0.14s ease;

  &:hover {
    border-color: var(--brand-primary);
  }
`;

const ViewToggle = styled.div`
  display: inline-flex;
  border: 1px solid var(--brand-border);
  border-radius: var(--radius-sm);
  overflow: hidden;
  background: #ffffff;
`;

const ViewBtn = styled.button`
  border: none;
  padding: 7px 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  background: ${({ $active }) => ($active ? 'var(--brand-primary-soft)' : 'transparent')};
  color: ${({ $active }) => ($active ? 'var(--brand-primary-dark)' : 'var(--brand-muted)')};
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 16px;
`;

const ProjectCard = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 20px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;

  &:hover {
    border-color: var(--brand-primary-border);
    box-shadow: var(--shadow-md);
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
`;

const CardName = styled.h3`
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--brand-text);
  line-height: 1.3;
`;

const CardDesc = styled.p`
  margin: 0;
  font-size: 0.84rem;
  color: var(--brand-muted);
  line-height: 1.5;
  flex: 1;
`;

const CardFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
`;

const DateText = styled.span`
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: var(--brand-muted);
`;

const ActionGroup = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const TableCard = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  box-shadow: var(--shadow-sm);
  overflow: hidden;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  min-width: 640px;

  th,
  td {
    padding: 13px 18px;
    text-align: left;
    border-bottom: 1px solid #f1f5f9;
    font-size: 0.85rem;
  }

  th {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--brand-muted);
    background: #f8fafc;
  }

  tr:last-child td {
    border-bottom: none;
  }
`;

const EmptyState = styled.div`
  background: var(--brand-surface);
  border: 1px dashed var(--brand-border);
  border-radius: 16px;
  padding: 52px 24px;
  text-align: center;
  color: var(--brand-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
`;

const RbacNotice = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 16px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid var(--brand-border);
  font-size: 0.82rem;
  color: var(--brand-muted);
`;

const STATUS_TONE = {
  active: 'brand',
  completed: 'success',
  archived: 'neutral',
};

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function Projects() {
  const { user, hasPermission } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const canCreate = hasPermission(PERMISSIONS.PROJECTS_CREATE);
  const canUpdate = hasPermission(PERMISSIONS.PROJECTS_UPDATE);
  const canDelete = hasPermission(PERMISSIONS.PROJECTS_DELETE);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listProjects({ status: statusFilter });
      setProjects(res.items);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to fetch projects.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        String(p.name || '').toLowerCase().includes(q) ||
        String(p.description || '').toLowerCase().includes(q)
    );
  }, [projects, search]);

  const openCreate = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const openEdit = (proj) => {
    setEditingProject(proj);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      const id = editingProject?._id || editingProject?.id;
      if (id) {
        await updateProject(id, payload);
        toast.success(`Updated "${payload.name}"`);
      } else {
        await createProject(payload);
        toast.success(`Created "${payload.name}"`);
      }
      setModalOpen(false);
      setEditingProject(null);
      await loadProjects();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save project.'));
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (proj) => {
    const id = proj._id || proj.id;
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    try {
      await deleteProject(id);
      toast.success(`Deleted "${proj.name}"`);
      setConfirmDeleteId(null);
      await loadProjects();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Delete blocked by RBAC or server error.'));
    }
  };

  return (
    <Page>
      <Toolbar>
        <SearchWrap>
          <IconSearch size={16} />
          <input
            className="field-input"
            type="search"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search projects"
          />
        </SearchWrap>

        <RightTools>
          <ViewToggle role="group" aria-label="View mode">
            <ViewBtn
              type="button"
              $active={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              title="Grid view"
              aria-label="Grid view"
            >
              <IconGrid size={16} />
            </ViewBtn>
            <ViewBtn
              type="button"
              $active={viewMode === 'table'}
              onClick={() => setViewMode('table')}
              title="Table view"
              aria-label="Table view"
            >
              <IconList size={16} />
            </ViewBtn>
          </ViewToggle>

          <ProtectedElement permission={PERMISSIONS.PROJECTS_CREATE}>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <IconPlus size={16} />
              New Project
            </button>
          </ProtectedElement>
        </RightTools>
      </Toolbar>

      <FilterBar>
        {['all', 'active', 'completed', 'archived'].map((status) => (
          <FilterPill
            key={status}
            type="button"
            $active={statusFilter === status}
            onClick={() => setStatusFilter(status)}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </FilterPill>
        ))}
      </FilterBar>

      {!canCreate && (
        <RbacNotice>
          <IconLock size={15} style={{ flexShrink: 0 }} />
          <span>
            Read-only mode: Your role (<strong>{getRoleLabel(user?.role)}</strong>) has{' '}
            <code>projects:read</code> access. Create, edit, and delete controls are hidden.
          </span>
        </RbacNotice>
      )}

      {canCreate && !canDelete && (
        <RbacNotice>
          <IconLock size={15} style={{ flexShrink: 0 }} />
          <span>
            Your role (<strong>{getRoleLabel(user?.role)}</strong>) can create and edit projects,
            while deletion is restricted to <strong>Admin</strong> and <strong>Owner</strong>.
          </span>
        </RbacNotice>
      )}

      {loading ? (
        <EmptyState>Loading projects from tenant database...</EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState>
          <IconFolder size={30} style={{ opacity: 0.4 }} />
          <strong>No matching projects</strong>
          <span>
            {search
              ? 'Try clearing your search filter.'
              : canCreate
                ? 'Create your first tenant-scoped project to verify live MongoDB persistence.'
                : 'No projects have been created in this workspace yet.'}
          </span>
        </EmptyState>
      ) : viewMode === 'grid' ? (
        <Grid>
          {filtered.map((proj) => {
            const id = proj._id || proj.id;
            const confirming = confirmDeleteId === id;
            return (
              <ProjectCard key={id}>
                <CardTop>
                  <CardName>{proj.name}</CardName>
                  <Badge tone={STATUS_TONE[proj.status] || 'neutral'} size="sm" dot>
                    {proj.status || 'active'}
                  </Badge>
                </CardTop>
                <CardDesc>{proj.description || 'No description provided.'}</CardDesc>
                <CardFooter>
                  <DateText>{formatDate(proj.createdAt)}</DateText>
                  <ActionGroup>
                    {canUpdate && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-xs"
                        onClick={() => openEdit(proj)}
                      >
                        <IconEdit size={13} /> Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        className={confirming ? 'btn btn-danger btn-xs' : 'btn btn-danger-ghost btn-xs'}
                        onClick={() => handleDelete(proj)}
                        onBlur={() => confirming && setConfirmDeleteId(null)}
                      >
                        <IconTrash size={13} />
                        {confirming ? 'Confirm?' : 'Delete'}
                      </button>
                    )}
                  </ActionGroup>
                </CardFooter>
              </ProjectCard>
            );
          })}
        </Grid>
      ) : (
        <TableCard>
          <div className="table-scroll">
            <Table>
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Created</th>
                  {(canUpdate || canDelete) && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((proj) => {
                  const id = proj._id || proj.id;
                  const confirming = confirmDeleteId === id;
                  return (
                    <tr key={id}>
                      <td style={{ fontWeight: 600 }}>{proj.name}</td>
                      <td style={{ color: 'var(--brand-muted)', maxWidth: 320 }}>
                        {proj.description || '—'}
                      </td>
                      <td>
                        <Badge tone={STATUS_TONE[proj.status] || 'neutral'} size="sm" dot>
                          {proj.status || 'active'}
                        </Badge>
                      </td>
                      <td className="mono" style={{ fontSize: '0.76rem', color: 'var(--brand-muted)' }}>
                        {formatDate(proj.createdAt)}
                      </td>
                      {(canUpdate || canDelete) && (
                        <td style={{ textAlign: 'right' }}>
                          <ActionGroup>
                            {canUpdate && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-xs"
                                onClick={() => openEdit(proj)}
                              >
                                Edit
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                className={confirming ? 'btn btn-danger btn-xs' : 'btn btn-danger-ghost btn-xs'}
                                onClick={() => handleDelete(proj)}
                                onBlur={() => confirming && setConfirmDeleteId(null)}
                              >
                                {confirming ? 'Confirm?' : 'Delete'}
                              </button>
                            )}
                          </ActionGroup>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        </TableCard>
      )}

      <ProjectModal
        isOpen={modalOpen}
        onClose={() => {
          if (!saving) {
            setModalOpen(false);
            setEditingProject(null);
          }
        }}
        onSubmit={handleSave}
        project={editingProject}
        saving={saving}
      />
    </Page>
  );
}

export default Projects;
