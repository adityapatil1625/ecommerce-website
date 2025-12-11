import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, MapPin, Calendar, Star } from 'lucide-react';
import type { FeedPost } from '@/types/feed';
import { Timestamp } from 'firebase/firestore';
import { getInitials } from '@/utils/getInitials';
import DynamicCalendarIcon from './DynamicCalendarIcon';
import styles from './FeedCard.module.scss';

interface EventCardProps {
  feed: FeedPost;
  rsvpStatus: 'going' | 'interested' | null;
  rsvpGoing: number;
  rsvpInterested: number;
  onRSVP: (status: 'going' | 'interested') => void;
  loading: boolean;
}

// Helper function to format countdown text with correct word order
const formatCountdownText = (count: number, time: string, action: string, inWord: string, lang: string) =>
  lang === 'kn' ? `${count} ${time}${inWord} ${action}` : `${action} ${count} ${time}`;


const EventCard = ({ feed, rsvpStatus, rsvpGoing, rsvpInterested, onRSVP, loading }: EventCardProps) => {
  const { t, i18n } = useTranslation();
  const [countdown, setCountdown] = useState<string>('');
  const [hasEnded, setHasEnded] = useState(false);
  const [endedText, setEndedText] = useState<string>('');
  const [organizerAvatarError, setOrganizerAvatarError] = useState(false);
  const eventDetails = feed.eventDetails;

  const organizer = eventDetails?.organizer || feed.author;

  useEffect(() => {
    if (!eventDetails) return;

    const updateCountdown = () => {
      const now = new Date();
      const startDate = eventDetails.startDate.toDate();
      const endDate = eventDetails.endDate.toDate();
      const startDiffMs = startDate.getTime() - now.getTime();
      const endDiffMs = endDate.getTime() - now.getTime();

      // Event has ended
      if (endDiffMs <= 0) {
        setHasEnded(true);
        setCountdown('');

        // Calculate how long ago it ended
        const daysSinceEnded = Math.abs(Math.floor(endDiffMs / (1000 * 60 * 60 * 24)));

        if (daysSinceEnded === 0) {
          setEndedText(t('feeds.event.endedToday'));
        } else if (daysSinceEnded === 1) {
          setEndedText(t('feeds.event.endedYesterday'));
        } else if (daysSinceEnded <= 7) {
          setEndedText(t('feeds.event.endedDaysAgo', { count: daysSinceEnded }));
        } else {
          // For older events, show the date
          const locale = i18n.language === 'kn' ? 'kn-IN' : 'en-US';
          setEndedText(`${t('feeds.event.endedOn')} ${endDate.toLocaleDateString(locale, {
            month: 'long',
            day: 'numeric',
            year: endDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
          })}`);
        }
        return;
      }

      setHasEnded(false);

      // Event is ongoing (started but not ended)
      if (startDiffMs <= 0 && endDiffMs > 0) {
        const days = Math.floor(endDiffMs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((endDiffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

        if (days > 0) {
          const dayLabel = days > 1 ? t('feeds.event.days') : t('feeds.event.day');
          setCountdown(formatCountdownText(
            days,
            dayLabel,
            t('feeds.event.endsIn'),
            t('feeds.event.in'),
            i18n.language
          ));
        } else if (hours > 0) {
          const hourLabel = hours > 1 ? t('feeds.event.hours') : t('feeds.event.hour');
          setCountdown(formatCountdownText(
            hours,
            hourLabel,
            t('feeds.event.endsIn'),
            t('feeds.event.in'),
            i18n.language
          ));
        } else {
          setCountdown(t('feeds.event.endingSoon'));
        }
        return;
      }

      // Event hasn't started yet
      const days = Math.floor(startDiffMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((startDiffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((startDiffMs % (1000 * 60 * 60)) / (1000 * 60));

      if (days > 0) {
        const dayLabel = days > 1 ? t('feeds.event.days') : t('feeds.event.day');
        setCountdown(formatCountdownText(
          days,
          dayLabel,
          t('feeds.event.startsIn'),
          t('feeds.event.in'),
          i18n.language
        ));
      } else if (hours > 0) {
        const hourLabel = hours > 1 ? t('feeds.event.hours') : t('feeds.event.hour');
        setCountdown(formatCountdownText(
          hours,
          hourLabel,
          t('feeds.event.startsIn'),
          t('feeds.event.in'),
          i18n.language
        ));
      } else if (minutes > 0) {
        const minuteLabel = minutes > 1 ? t('feeds.event.minutes') : t('feeds.event.minute');
        setCountdown(formatCountdownText(
          minutes,
          minuteLabel,
          t('feeds.event.startsIn'),
          t('feeds.event.in'),
          i18n.language
        ));
      } else {
        setCountdown(t('feeds.event.startingSoon'));
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [eventDetails, i18n.language, t]);

  if (!eventDetails) return null;

  const formatEventDate = (timestamp: Timestamp) => {
    const date = timestamp.toDate();
    const locale = i18n.language === 'kn' ? 'kn-IN' : 'en-US';

    return {
      day: date.getDate(),
      month: date.toLocaleString(locale, { month: 'short' }).toUpperCase(),
      time: date.toLocaleTimeString(locale, {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      }),
      fullDate: date.toLocaleDateString(locale, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
    };
  };

  const startDateInfo = formatEventDate(eventDetails.startDate);
  const endDateInfo = formatEventDate(eventDetails.endDate);

  const startDate = eventDetails.startDate.toDate();
  const endDate = eventDetails.endDate.toDate();

  // Check if dates are on same day
  const isSameDay = startDate.toDateString() === endDate.toDateString();

  // Check if dates are in same year
  const isSameYear = startDate.getFullYear() === endDate.getFullYear();

  // Check if dates are in same month
  const isSameMonth = startDate.getMonth() === endDate.getMonth() && isSameYear;

  // Format end date intelligently
  const getEndDateDisplay = () => {
    const locale = i18n.language === 'kn' ? 'kn-IN' : 'en-US';
    const atText = t('feeds.event.at');

    if (isSameDay) {
      // Same day: just show end time
      return endDateInfo.time;
    } else if (isSameMonth) {
      // Same month: show "Day DD at Time"
      return `${endDate.toLocaleDateString(locale, { weekday: 'long', day: 'numeric' })} ${atText} ${endDateInfo.time}`;
    } else if (isSameYear) {
      // Same year: show "Month DD at Time"
      return `${endDate.toLocaleDateString(locale, { month: 'long', day: 'numeric' })} ${atText} ${endDateInfo.time}`;
    } else {
      // Different year: show full date
      return `${endDateInfo.fullDate} ${atText} ${endDateInfo.time}`;
    }
  };

  return (
    <div className={styles['event-specific']}>
      {/* Event Header with Dynamic Calendar Icon and Date Info */}
      <div className={styles['event-header']}>
        <div className={styles['event-header-content']}>
          <DynamicCalendarIcon month={startDateInfo.month} day={startDateInfo.day} />

          <div className={styles['event-info']}>
            <div className={styles['event-info-main']}>
              {/* Date Time Info */}
              <div className={styles['event-datetime-compact']}>
                <Clock size={14} />
                <div className={styles['event-datetime-text']}>
                  <div>
                    {startDateInfo.fullDate} {t('feeds.event.at')} {startDateInfo.time}
                  </div>
                  <div className={styles['event-end-date']}>
                    {t('feeds.event.to')} {getEndDateDisplay()}
                  </div>
                </div>
              </div>

              {/* Venue */}
              {eventDetails.venue && (
                <div className={styles['event-venue-compact']}>
                  <MapPin size={14} />
                  <span>{eventDetails.venue}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RSVP Section or Ended Status */}
        {hasEnded ? (
          <div className={styles['event-ended']}>
            <div className={styles['event-ended-text']}>
              {endedText}
            </div>
          </div>
        ) : (
          <div className={styles['event-rsvp-section']}>
            {/* Countdown inline with buttons */}
            {countdown && (
              <div className={styles['event-countdown']}>
                {countdown}
              </div>
            )}
            <button
              className={`${styles['rsvp-button']} ${styles['rsvp-going']} ${rsvpStatus === 'going' ? styles.active : ''}`}
              onClick={() => onRSVP('going')}
              disabled={loading}
            >
              <Calendar size={14} />
              <span>{t('feeds.buttons.going')}</span>
              {rsvpGoing > 0 && <span className={styles['rsvp-count']}>{rsvpGoing}</span>}
            </button>
            <button
              className={`${styles['rsvp-button']} ${styles['rsvp-interested']} ${rsvpStatus === 'interested' ? styles.active : ''}`}
              onClick={() => onRSVP('interested')}
              disabled={loading}
            >
              <Star size={14} />
              <span>{t('feeds.buttons.interested')}</span>
              {rsvpInterested > 0 && <span className={styles['rsvp-count']}>{rsvpInterested}</span>}
            </button>
          </div>
        )}
      </div>

      {/* Organizer - Only if different from author */}
      {eventDetails.organizer && eventDetails.organizer.id !== feed.author.id && (
        <div className={styles['event-organizer']}>
          <div className={styles['organizer-label']}>Organized by</div>
          <div className={styles['organizer-info']}>
            {organizer.avatar && !organizerAvatarError ? (
              <img
                src={organizer.avatar}
                alt={organizer.name}
                className={styles['organizer-avatar']}
                onError={() => setOrganizerAvatarError(true)}
              />
            ) : (
              <div className={styles['organizer-avatar-placeholder']}>
                {getInitials(organizer.name)}
              </div>
            )}
            <span className={styles['organizer-name']}>{organizer.name}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default EventCard;
