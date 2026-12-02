import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { KnowledgeBaseModal } from '../KnowledgeBaseModal';
import { TeachingAssistant } from '../TeachingAssistant';
import { ragService } from '../../services/ragService';
import { personalLLM } from '../../services/personalLLM';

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

  it('Positive + Negative: handles custom LLM training validation and live classification', async () => {
    render(
      <KnowledgeBaseModal
        isOpen={true}
        onClose={vi.fn()}
        onVisualizeText={vi.fn()}
        initialTab="train"
      />
    );

    // Negative: submitting empty training sample shows error alert
    const trainBtn = screen.getByRole('button', { name: /Train Sample/i });
    fireEvent.click(trainBtn);
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('at least 5 characters');
    });

    // Positive: submitting valid sample succeeds and live probe displays predicted intent
    const textarea = screen.getByPlaceholderText(/Vector databases/i);
    fireEvent.change(textarea, {
      target: { value: 'Load balancers distribute incoming traffic across healthy replicas' },
    });
    fireEvent.click(trainBtn);

    await waitFor(() => {
      expect(screen.getByText(/Personal LLM trained!/i)).toBeTruthy();
    });

    const probeInput = screen.getByPlaceholderText(/Type any sentence to inspect/i);
    fireEvent.change(probeInput, {
      target: { value: 'SQL vs NoSQL indexing speed' },
    });

    await waitFor(() => {
      const predBox = screen.getByText(/Predicted Intent:/i).closest('div');
      expect(predBox?.textContent).toMatch(/comparison/i);
    });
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

    const vizRagBtn = screen.getByRole('button', { name: /Visualize RAG Answer/i });
    fireEvent.click(vizRagBtn);
    expect(onGenerateFromText).toHaveBeenCalledTimes(1);
    expect(onGenerateFromText.mock.calls[0][0]).not.toContain('How does the pipeline work?');
    expect(onGenerateFromText.mock.calls[0][0]).toContain('TF-IDF pipeline');
  });
});
