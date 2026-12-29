import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { IconX } from './Icons';

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  animation: tosFadeIn 0.16s ease-out both;
`;

const Dialog = styled.div`
  width: 100%;
  max-width: 500px;
  background: #ffffff;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-xl);
  border: 1px solid var(--brand-border);
  overflow: hidden;
  animation: tosSlideUp 0.2s ease-out both;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--brand-border);
`;

const Title = styled.h3`
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const CloseBtn = styled.button`
  border: none;
  background: transparent;
  color: var(--brand-muted);
  cursor: pointer;
  padding: 6px;
  border-radius: 8px;
  display: inline-flex;
  &:hover {
    background: #f1f5f9;
    color: var(--brand-text);
  }
`;

const Form = styled.form`
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
`;

const ErrorBanner = styled.div`
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--status-danger-bg);
  color: var(--status-danger-text);
  border: 1px solid var(--status-danger-border);
  font-size: 0.85rem;
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 6px;
`;

export function ProjectModal({ isOpen, onClose, onSubmit, project = null, saving = false }) {
  const isEditing = Boolean(project?._id || project?.id);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('active');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName(project?.name || '');
    setDescription(project?.description || '');
    setStatus(project?.status || 'active');
    setError('');
  }, [isOpen, project]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, saving]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setError('Project name must be at least 2 characters.');
      return;
    }
    setError('');
    try {
      await onSubmit({
        name: trimmedName,
        description: description.trim(),
        status,
      });
    } catch (err) {
      setError(err?.message || 'Unable to save project.');
    }
  };

  return (
    <Overlay onClick={() => !saving && onClose()} role="dialog" aria-modal="true" aria-labelledby="project-modal-title">
      <Dialog onClick={(e) => e.stopPropagation()}>
        <Header>
          <Title id="project-modal-title">{isEditing ? 'Edit Project' : 'Create New Project'}</Title>
          <CloseBtn type="button" onClick={onClose} disabled={saving} aria-label="Close modal">
            <IconX size={18} />
          </CloseBtn>
        </Header>

        <Form onSubmit={handleSubmit}>
          {error && <ErrorBanner>{error}</ErrorBanner>}

          <div>
            <label className="field-label" htmlFor="project-name">
              Project Name
            </label>
            <input
              id="project-name"
              className="field-input"
              type="text"
              placeholder="e.g. Q4 Enterprise Migration"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div>
            <label className="field-label" htmlFor="project-description">
              Description
            </label>
            <textarea
              id="project-description"
              className="field-textarea"
              placeholder="Scope, milestones, or deliverable notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="project-status">
              Status
            </label>
            <select
              id="project-status"
              className="field-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <Footer>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Project'}
            </button>
          </Footer>
        </Form>
      </Dialog>
    </Overlay>
  );
}

export default ProjectModal;
