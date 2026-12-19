import { useEffect, useRef, useState } from 'react';
import type { ThirteenCluesColor, ThirteenCluesLogEntry, ThirteenCluesPlayerView } from 'shared';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../components/ui';
import { cn } from '../../../utils/cn';
import { ThirteenCluesCasebook } from './ThirteenCluesCasebook';
import { ThirteenCluesLog } from './ThirteenCluesLog';

type NotebookTab = 'casebook' | 'log';

type Props = {
  selecting: boolean;
  storageKey: string;
  removedSuits: readonly ThirteenCluesColor[];
  activeCardIds: readonly string[];
  visibleCardIds: readonly string[];
  finished?: boolean;
  log: ThirteenCluesLogEntry[];
  players: ThirteenCluesPlayerView['players'];
  myId: string;
  className?: string;
};

function defaultOpen() {
  return typeof matchMedia !== 'function' || !matchMedia('(max-width: 640px)').matches;
}

function latestOwnQuestionId(log: ThirteenCluesLogEntry[], myId: string): number | null {
  for (let i = log.length - 1; i >= 0; i -= 1) {
    const entry = log[i];
    if (entry?.kind === 'question' && entry.askerId === myId) return entry.id;
  }
  return null;
}

export function ThirteenCluesNotebook({
  selecting,
  storageKey,
  removedSuits,
  activeCardIds,
  visibleCardIds,
  finished = false,
  log,
  players,
  myId,
  className,
}: Props) {
  const [tab, setTab] = useState<NotebookTab>(selecting ? 'log' : 'casebook');
  const [open, setOpen] = useState(defaultOpen);
  const activeTab: NotebookTab = selecting ? 'log' : tab;
  const ownQuestionId = latestOwnQuestionId(log, myId);
  const seenOwnQuestionId = useRef<number | null | undefined>(undefined);

  useEffect(() => {
    if (!selecting) setTab('casebook');
  }, [selecting]);

  useEffect(() => {
    if (selecting) return;
    if (seenOwnQuestionId.current === undefined) {
      seenOwnQuestionId.current = ownQuestionId;
      return;
    }
    if (ownQuestionId == null || ownQuestionId === seenOwnQuestionId.current) return;
    seenOwnQuestionId.current = ownQuestionId;
    setTab('log');
    setOpen(true);
  }, [ownQuestionId, selecting]);

  return (
    <section
      className={cn('tc-panel tc-notebook', className)}
      aria-label="สมุดจดและบันทึกการสืบสวน"
    >
      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          setTab(value as NotebookTab);
          setOpen(true);
        }}
        className="flex flex-col gap-2"
      >
        <header className="tc-notebook__head">
          {selecting ? (
            <h2 className="tc-panel__title">บันทึกการสืบสวน</h2>
          ) : (
            <TabsList aria-label="สมุดจดและบันทึก" className="tc-notebook__tabs">
              <TabsTrigger value="casebook">สมุดจดสืบสวน</TabsTrigger>
              <TabsTrigger value="log">
                บันทึกการสืบสวน
                {log.length > 0 ? ` · ${log.length}` : ''}
              </TabsTrigger>
            </TabsList>
          )}
          <button
            type="button"
            className="tc-link-btn tc-notebook__toggle"
            aria-expanded={open}
            aria-controls="tc-notebook-body"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'ซ่อน' : 'แสดง'}
          </button>
        </header>

        {open ? (
          <div id="tc-notebook-body">
            {selecting ? (
              <ThirteenCluesLog log={log} players={players} myId={myId} embedded />
            ) : (
              <>
                <TabsContent value="casebook">
                  <ThirteenCluesCasebook
                    storageKey={storageKey}
                    removedSuits={removedSuits}
                    activeCardIds={activeCardIds}
                    visibleCardIds={visibleCardIds}
                    finished={finished}
                    embedded
                  />
                </TabsContent>
                <TabsContent value="log">
                  <ThirteenCluesLog log={log} players={players} myId={myId} embedded />
                </TabsContent>
              </>
            )}
          </div>
        ) : null}
      </Tabs>
    </section>
  );
}
