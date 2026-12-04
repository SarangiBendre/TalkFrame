import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { KnowledgeBaseModal } from '../KnowledgeBaseModal';
import { TeachingAssistant } from '../TeachingAssistant';
import { AdminPortal } from '../AdminPortal';
import { AdminAnalyticsView } from '../AdminAnalyticsView';
import { ragService } from '../../services/ragService';
import { personalLLM } from '../../services/personalLLM';
import { authService, DEFAULT_USERS } from '../../services/authService';
import App from '../../App';

describe('KnowledgeBaseModal UI Flows (Positive & Negative Testing)', () => {
  beforeEach(() => {
    ragService.clearAll();
    personalLLM.resetCustomTraining();
  });

  it('Positive: indexes uploaded .md file and triggers visualization via button click', async () => {
    const onVisualizeText = vi.fn();
    const onClose = vi.fn();

    render(
      <KnowledgeBaseModal
        isOpen={true}
        onClose={onClose}
        onVisualizeText={onVisualizeText}
      />
    );

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const mdFile = new File(
      ['# Cloud Architecture\nCloud systems consist of API Gateway, Compute, and Storage.'],
      'cloud.md',
      { type: 'text/markdown' }
    );

    fireEvent.change(fileInput, { target: { files: [mdFile] } });

    await waitFor(() => {
      expect(screen.getByText('cloud.md')).toBeTruthy();
    });

    const visualizeBtn = screen.getByRole('button', { name: /Visualize$/i });
    fireEvent.click(visualizeBtn);

    expect(onVisualizeText).toHaveBeenCalledTimes(1);
    expect(onVisualizeText.mock.calls[0][1]).toBe('cloud.md');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Negative: rejects invalid file extension (.exe) and renders explicit alert banner', async () => {
    render(
      <KnowledgeBaseModal
        isOpen={true}
        onClose={vi.fn()}
        onVisualizeText={vi.fn()}
      />
    );

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const badFile = new File([new Uint8Array([0x4d, 0x5a])], 'virus.exe', {
      type: 'application/octet-stream',
    });

    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      const alert = screen.getByRole('alert');
      expect(alert.textContent).toContain('Unsupported format');
    });
  });

  it('Negative: does not expose manual LLM training tabs or controls to end users', () => {
    render(
      <KnowledgeBaseModal
        isOpen={true}
        onClose={vi.fn()}
        onVisualizeText={vi.fn()}
      />
    );

    expect(screen.queryByText(/Train Personal LLM/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Train Sample/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Train on Docs/i })).toBeNull();
  });

  it('Positive: Teaching Assistant responds cleanly to general prompts even without uploaded docs', async () => {
    const onGenerateFromText = vi.fn();
    render(
      <TeachingAssistant
        isOpen={true}
        onClose={vi.fn()}
        onGenerateFromText={onGenerateFromText}
        onClearCanvas={vi.fn()}
        onFitView={vi.fn()}
        onChangeLayout={vi.fn()}
        nodeCount={0}
      />
    );

    const input = screen.getByPlaceholderText(/Ask assistant anything/i);
    fireEvent.change(input, { target: { value: 'Compare SQL vs NoSQL' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/Database Paradigms/i)).toBeTruthy();
    });

    const vizBtn = screen.getByRole('button', { name: /Visualize on Canvas/i });
    fireEvent.click(vizBtn);
    expect(onGenerateFromText).toHaveBeenCalledTimes(1);
    expect(onGenerateFromText.mock.calls[0][0]).toContain('NoSQL');
  });

  it('Negative: submitting blank RAG query shows validation alert instead of crashing', async () => {
    render(
      <KnowledgeBaseModal
        isOpen={true}
        onClose={vi.fn()}
        onVisualizeText={vi.fn()}
        initialTab="rag"
      />
    );

    const retrieveBtn = screen.getByRole('button', { name: /Retrieve/i });
    fireEvent.click(retrieveBtn);

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Enter a topic or question');
    });
  });

  it('Positive: routes uploaded-doc questions containing "pipeline" to RAG instead of hardcoded template', async () => {
    ragService.indexDocument({
      fileName: 'rag-pipeline.md',
      format: 'md',
      fileSizeBytes: 180,
      text: 'The document parser ingests files. The TF-IDF pipeline ranks matching chunks locally.',
      pageCount: 1,
      wordCount: 14,
      sections: [
        {
          title: 'Pipeline',
          content: 'The document parser ingests files. The TF-IDF pipeline ranks matching chunks locally.',
          indexLabel: 'Section 1',
        },
      ],
    });

    const onGenerateFromText = vi.fn();
    render(
      <TeachingAssistant
        isOpen={true}
        onClose={vi.fn()}
        onGenerateFromText={onGenerateFromText}
        onClearCanvas={vi.fn()}
        onFitView={vi.fn()}
        onChangeLayout={vi.fn()}
        nodeCount={0}
      />
    );

    const input = screen.getByPlaceholderText(/Ask assistant anything/i);
    fireEvent.change(input, { target: { value: 'How does the pipeline work?' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText(/rag-pipeline\.md/i)).toBeTruthy();
    });
    expect(onGenerateFromText).not.toHaveBeenCalled();

    const vizRagBtn = screen.getByRole('button', { name: /Visualize on Canvas/i });
    fireEvent.click(vizRagBtn);
    expect(onGenerateFromText).toHaveBeenCalledTimes(1);
    expect(onGenerateFromText.mock.calls[0][0]).not.toContain('How does the pipeline work?');
    expect(onGenerateFromText.mock.calls[0][0]).toContain('TF-IDF pipeline');
  });

  it('Positive: persists collapsed hamburger sidebar state across App remount/refresh', async () => {
    localStorage.removeItem('talkframe_sidebar_open');
    authService.switchRole('user');

    const { unmount } = render(<App />);
    const closeBtn = await screen.findByTitle('Minimize Console');
    fireEvent.click(closeBtn);

    expect(localStorage.getItem('talkframe_sidebar_open')).toBe('false');
    expect(screen.getByTitle('Expand Presenter Console (Menu)')).toBeTruthy();

    unmount();

    // Simulate page refresh / fresh mount while localStorage has talkframe_sidebar_open="false"
    render(<App />);
    expect(await screen.findByTitle('Expand Presenter Console (Menu)')).toBeTruthy();
    expect(screen.queryByTitle('Minimize Console')).toBeNull();

    localStorage.removeItem('talkframe_sidebar_open');
    authService.signOut();
  });

  it('Positive + Negative: AdminPortal renders Analytics tab only for admin and blocks standard users', async () => {
    const { rerender } = render(
      <AdminPortal
        currentUser={DEFAULT_USERS.admin}
        engineMode="personal-llm"
        layoutMode="auto"
        gridStyle="dots"
        onChangeEngineMode={vi.fn()}
        onChangeLayoutMode={vi.fn()}
        onChangeGridStyle={vi.fn()}
        onOpenStudio={vi.fn()}
        onRestoreSessionToStudio={vi.fn()}
        onSignOut={vi.fn()}
      />
    );

    const analyticsBtn = screen.getByRole('button', { name: /^Analytics$/i });
    fireEvent.click(analyticsBtn);

    expect(await screen.findByText(/Analytics & Visualizations/i)).toBeTruthy();
    expect(screen.getByText(/Concept & Edge Growth Across Sessions/i)).toBeTruthy();
    expect(screen.getByText(/Diagram Layout Mix/i)).toBeTruthy();
    expect(screen.getByText(/Lecture Map Complexity/i)).toBeTruthy();
    expect(screen.getByText(/Telemetry Signal Breakdown/i)).toBeTruthy();

    const subjectSelect = screen.getByLabelText(/Filter analytics by subject/i) as HTMLSelectElement;
    expect(subjectSelect.value).toBe('ALL');
    if (subjectSelect.options.length > 1) {
      fireEvent.change(subjectSelect, { target: { value: subjectSelect.options[1].value } });
      expect(subjectSelect.value).toBe(subjectSelect.options[1].value);
    }

    // Negative: non-admin user must be blocked inside AdminPortal and AdminAnalyticsView
    rerender(
      <AdminPortal
        currentUser={DEFAULT_USERS.user}
        engineMode="personal-llm"
        layoutMode="auto"
        gridStyle="dots"
        onChangeEngineMode={vi.fn()}
        onChangeLayoutMode={vi.fn()}
        onChangeGridStyle={vi.fn()}
        onOpenStudio={vi.fn()}
        onRestoreSessionToStudio={vi.fn()}
        onSignOut={vi.fn()}
      />
    );
    expect(screen.getByText(/Access Restricted — Admin Only/i)).toBeTruthy();
    expect(screen.queryByText(/Concept & Edge Growth Across Sessions/i)).toBeNull();

    rerender(
      <AdminAnalyticsView
        currentUser={DEFAULT_USERS.user}
        users={[DEFAULT_USERS.user]}
        lectures={[]}
        logs={[]}
        ragDocuments={[]}
        ragChunkCount={0}
        isRefreshing={false}
        onRefresh={vi.fn()}
        onJumpToTab={vi.fn()}
        onOpenLecture={vi.fn()}
      />
    );
    expect(screen.getByText(/Access Restricted — Admin Only/i)).toBeTruthy();
  });
});
