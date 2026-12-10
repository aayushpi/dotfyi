import { ContactChat } from './ContactChat';
import { SignoffLink } from './SignoffLink';

const LINKEDIN_URL = 'https://www.linkedin.com/in/aayushpi/';

// Same size as the sign-off line, so the footer reads as one quiet list.
const LINK = 'text-[16px] text-ink m-0';

export const SiteFooter = () => (
  <footer className="px-6 lg:px-0 pb-32 md:pb-48">
    <div className="grid grid-cols-12">
      <div className="col-span-12 lg:col-start-2 lg:col-span-8 border-t border-border-subtle pt-10">
        {/* Same columns as NoteRow (date | cover | content) so the list lines up with note titles. */}
        <div className="grid grid-cols-1 md:gap-x-8 md:grid-cols-[150px_152px_1fr]">
          <div className="flex flex-col md:col-start-3">
            <div className="flex flex-col gap-3">
              <ContactChat className={LINK} />
              <p className={LINK}>
                <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
              </p>
            </div>
            <SignoffLink className={`${LINK} mt-10`} />
          </div>
        </div>
      </div>
    </div>
  </footer>
);
