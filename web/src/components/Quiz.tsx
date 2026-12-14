import { CourseLink } from './CourseLink';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { deal, type Question } from '../../../shared/questions';
import { useCurriculum } from '../App';
import { t } from '../i18n';
import { InlineMd } from '../viz/InlineMd';
import { Icon } from './Icon';
import { askTutor } from './tutorEvents';

function Prompt({
  question,
  picked,
  choose,
  label,
  actions,
}: {
  question: Question;
  picked: number | undefined;
  choose: (index: number) => void;
  label?: string;
  actions?: ReactNode;
}) {
  const { prompt, options, explain } = question;
  const answer = picked === undefined ? undefined : options[picked];

  return (
    <div className="quiz">
      <div className="quiz-q">
        {label && <span className="quiz-label">{label} </span>}
        <InlineMd text={prompt} />
      </div>
      <div className="quiz-opts">
        {options.map((option, i) => (
          <button
            key={option.text}
            disabled={!!answer}
            aria-pressed={picked === i}
            className={
              'quiz-opt' +
              (answer && option.right ? ' right' : '') +
              (picked === i && !option.right ? ' wrong' : '')
            }
            onClick={() => choose(i)}
          >
            <InlineMd text={option.text} />
          </button>
        ))}
      </div>
      {answer && (
        <>
          <div className="quiz-explain" role="status">
            <b style={{ color: answer.right ? 'var(--ok)' : 'var(--bad)' }}>
              {answer.right ? t('quiz.right') : t('quiz.wrong')}
            </b>
            <InlineMd text={explain} />
          </div>
          <div className="quiz-actions">
            {!answer.right && (
              <button
                className="btn small"
                onClick={() =>
                  askTutor(
                    `In the question “${prompt}” I chose “${answer.text}”. Can we work through a small example so I can see where I went wrong?`,
                  )
                }
              >
                <Icon name="chat" size={14} /> Ask mentor
              </button>
            )}
            {actions}
          </div>
        </>
      )}
    </div>
  );
}

/** In a warm-up, the caller controls the next card and records only the first response. */
export function Quiz({ source, onAnswer }: { source: string; onAnswer?: (right: boolean) => void }) {
  const [question, setQuestion] = useState(() => deal(source)[0]);
  const [picked, setPicked] = useState<number>();
  function reset() {
    setQuestion(deal(source)[0]);
    setPicked(undefined);
  }
  return (
    <Prompt
      question={question}
      picked={picked}
      label={t('quiz.check')}
      choose={(i) => {
        setPicked(i);
        onAnswer?.(question.options[i].right);
      }}
      actions={
        !onAnswer && (
          <button className="btn small" onClick={reset}>
            {t('quiz.retry')}
          </button>
        )
      }
    />
  );
}

/** One problem at a time. The results are advice, never a prerequisite for opening a drill. */
export function Checkpoint({ source }: { source: string }) {
  const { find } = useCurriculum();
  const [questions, setQuestions] = useState(() => deal(source));
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);
  const box = useRef<HTMLElement>(null);
  const requestedFocus = useRef(false);
  const finished = answers.length === questions.length;
  const question = questions[index];
  const correct = (n: number) => questions[n].options[answers[n]]?.right;
  const missed = questions.filter((_, n) => answers[n] !== undefined && !correct(n));
  const revisit = [...new Set(missed.map((q) => q.lesson))];

  function show(n: number) {
    requestedFocus.current = true;
    setIndex(n);
  }
  function reset() {
    setQuestions(deal(source));
    setAnswers([]);
    show(0);
  }
  useLayoutEffect(() => {
    if (!requestedFocus.current) return;
    requestedFocus.current = false;
    const heading = box.current?.querySelector<HTMLElement>('.quiz-q, .check-summary');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'nearest' });
    }
  }, [questions, index]);

  return (
    <section className="checkpoint" aria-label="Chapter check" ref={box}>
      <div className="check-bar">
        <strong>Chapter check</strong>
        <span>{question ? `${index + 1} of ${questions.length}` : 'Review'}</span>
        <div className="spacer" />
        {questions.map((_, n) => (
          <button
            key={n}
            aria-current={index === n ? 'step' : undefined}
            disabled={n > answers.length}
            className={answers[n] === undefined ? '' : correct(n) ? 'right' : 'wrong'}
            aria-label={`Question ${n + 1}${answers[n] === undefined ? '' : correct(n) ? ', correct' : ', review'}`}
            onClick={() => {
              if (n !== index) show(n);
            }}
          >
            {answers[n] === undefined ? n + 1 : <Icon name={correct(n) ? 'check' : 'refresh'} size={14} />}
          </button>
        ))}
      </div>
      {question ? (
        <Prompt
          key={index}
          question={question}
          picked={answers[index]}
          choose={(i) => setAnswers([...answers, i])}
          actions={
            <>
              {answers[index] !== undefined && !correct(index) && (
                <CourseLink className="btn small" href={`/learn/${question.lesson}`}>
                  <Icon name="book" size={14} /> Revisit lesson
                </CourseLink>
              )}
              <div className="spacer" />
              <button
                className="btn small primary"
                onClick={() => show(finished ? questions.length : index + 1)}
              >
                {finished ? 'See results' : 'Next question'} <Icon name="right" size={14} />
              </button>
            </>
          }
        />
      ) : (
        <div className="check-summary" role="status">
          <strong>
            {questions.length - missed.length} of {questions.length} correct
          </strong>
          {!revisit.length ? (
            <p>Try applying these ideas in the drill.</p>
          ) : (
            <>
              <p>Review a missed question above or revisit its lesson. The drill stays available.</p>
              {revisit.map((key) => (
                <CourseLink key={key} href={`/learn/${key}`}>
                  <Icon name="book" size={15} /> {find(key)?.item.title ?? key}
                </CourseLink>
              ))}
            </>
          )}
          <button className="btn small" onClick={reset}>
            <Icon name="refresh" size={14} /> Try again
          </button>
        </div>
      )}
    </section>
  );
}
