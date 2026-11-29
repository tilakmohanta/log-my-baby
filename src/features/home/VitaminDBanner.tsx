import styles from './VitaminDBanner.module.css'

/** S8 reminder: floats top-centre over the button grid while Vitamin D is due. */
export function VitaminDBanner({ onMarkGiven }: { onMarkGiven: () => void }) {
  return (
    <div role="alert" className={styles.banner}>
      <span>Vitamin D due</span>
      <button type="button" className={styles.action} onClick={onMarkGiven}>
        Mark as given
      </button>
    </div>
  )
}
