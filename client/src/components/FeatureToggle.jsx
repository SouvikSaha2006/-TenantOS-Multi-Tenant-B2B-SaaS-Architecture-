import React from 'react';
import styled from 'styled-components';

const Wrapper = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ $disabled }) => ($disabled ? 0.58 : 1)};
  user-select: none;
`;

const HiddenInput = styled.input`
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
`;

const Track = styled.span`
  position: relative;
  width: 42px;
  height: 24px;
  border-radius: 9999px;
  background: ${({ $checked }) => ($checked ? 'var(--brand-primary)' : '#cbd5e1')};
  transition: background-color 0.18s ease, box-shadow 0.18s ease;
  flex-shrink: 0;

  ${HiddenInput}:focus-visible + & {
    box-shadow: 0 0 0 3px var(--brand-primary-soft);
  }
`;

const Thumb = styled.span`
  position: absolute;
  top: 3px;
  left: ${({ $checked }) => ($checked ? '21px' : '3px')};
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.2);
  transition: left 0.18s ease;
`;

const LabelText = styled.span`
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--brand-text);
`;

/**
 * Accessible pill toggle.
 * Exact prop signature preserved for frontend-feature drop-in compatibility.
 */
export function FeatureToggle({ checked, onChange, label, disabled = false }) {
  return (
    <Wrapper $disabled={disabled}>
      <HiddenInput
        type="checkbox"
        checked={Boolean(checked)}
        disabled={disabled}
        onChange={(e) => {
          if (disabled || !onChange) return;
          onChange(e.target.checked);
        }}
      />
      <Track $checked={Boolean(checked)}>
        <Thumb $checked={Boolean(checked)} />
      </Track>
      {label && <LabelText>{label}</LabelText>}
    </Wrapper>
  );
}

export default FeatureToggle;
