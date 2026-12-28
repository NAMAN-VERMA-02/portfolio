import { forwardRef } from 'react';

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

// Every merged pull request, by project, on a panel over the hall.
const PullRequests = forwardRef(function PullRequests({ list, onClose }, ref) {
  const repos = [...new Set(list.map((p) => p.repo))];
  return (
    <dialog ref={ref} className="prs" aria-labelledby="prs-title" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="prs__in" data-lenis-prevent>
        <div className="prs__head">
          <h2 id="prs-title">{list.length} pull requests merged into other people’s projects</h2>
          <button type="button" className="lie__btn" onClick={(e) => e.currentTarget.closest('dialog').close()}>Close</button>
        </div>
        <p>Friends’ and teammates’ repositories don’t count, and neither does getting my own project listed somewhere.</p>
        {repos.map((repo) => {
          const some = list.filter((p) => p.repo === repo);
          return (
            <section key={repo}>
              <h3>{repo.split('/')[1]} <span>{some.length}</span></h3>
              <ul>
                {some.map((p) => <li key={p.n}><a href={`https://github.com/${p.repo}/pull/${p.n}`} target="_blank" rel="noreferrer"><span>{p.title}</span><time dateTime={p.on}>{day.format(new Date(p.on))}</time></a></li>)}
              </ul>
            </section>
          );
        })}
      </div>
    </dialog>
  );
});
export default PullRequests;
