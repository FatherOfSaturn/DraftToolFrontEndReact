import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HelpTooltip } from './HelpTooltip';

describe('HelpTooltip', () => {
  afterEach(() => cleanup());

  it('opens on tap/click and exposes the description via role=tooltip', () => {
    render(<HelpTooltip text="The cube ID lives in Cube Cobra." label="Cube ID" />);
    const trigger = screen.getByRole('button', { name: 'About Cube ID' });

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.click(trigger);
    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('The cube ID lives in Cube Cobra.');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);

    fireEvent.click(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens on hover and closes on mouse leave', () => {
    render(<HelpTooltip text="Extra picks description" label="Extra picks" />);
    const trigger = screen.getByRole('button', { name: 'About Extra picks' });

    fireEvent.mouseEnter(trigger);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Extra picks description');

    fireEvent.mouseLeave(trigger);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('closes on Escape and on an outside pointer press', () => {
    render(<HelpTooltip text="Some help" label="Help" />);
    const trigger = screen.getByRole('button', { name: 'About Help' });

    fireEvent.click(trigger);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});
