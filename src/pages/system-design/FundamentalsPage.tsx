import { Link } from 'react-router-dom';
import { Icon } from '@/design-system/Icon';
import { PageIntro } from '@/features/system-design/ui/PageIntro';
import { content } from '@/features/system-design/content/repository';
import './pages.css';

export function FundamentalsPage() {
  let n = 0;
  return (
    <div className="page">
      <PageIntro
        eyebrow="Fundamentals"
        title="The building blocks."
        lead="Every topic answers the same questions: what problem it solves, what the options are, and what each one costs."
      />
      {content.categories.map((category) => (
        <section key={category.name} className="sd-group">
          <h2 className="group__title">{category.name}</h2>
          <ul className="rows">
            {category.items.map((topic) => (
              <li key={topic.slug}>
                <Link to={`/read/system-design/fundamentals/${topic.slug}`} className="row">
                  <span className="row__num">{String(++n).padStart(2, '0')}</span>
                  <span className="row__body">
                    <span className="row__title">{topic.title}</span>
                    <span className="row__text">{topic.summary}</span>
                  </span>
                  <Icon name="chevronRight" size={16} className="row__chevron" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
