"use client";
import { useClient, useFormContext } from "../../context/hooks";
import { ChevronLeftIcon, CloseIcon } from "../icons";
import IconButton from "../generic/Button";
import styles from "./header.module.css";

type HeaderProps = {
    progress: number;
};

const Header = ({ progress }: HeaderProps) => {
    const { form, dispatch } = useFormContext();
    const { company } = useClient();
    const closeModal = () => {
        window.parent.postMessage("close", "*");
    };
    // First letter of the first two words: "Reyes Appliance Repair" -> "RA".
    const avatarLetters = company.name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0] ?? "")
        .join("");

    return (
        <header className={styles.header}>
            <div className={styles.bar}>
                {/* Hidden once booked (the reducer ignores back then too); the
                    placeholder keeps the avatar and name from shifting left. */}
                {form.booking ? (
                    <span className={styles.backPlaceholder} aria-hidden />
                ) : (
                    <IconButton onClick={() => dispatch({ type: "back_step" })}>
                        <ChevronLeftIcon
                            viewBox="0 0 24 24"
                            width={24}
                            height={24}
                        />
                    </IconButton>
                )}
                <span className={styles.avatar} aria-hidden>
                    {avatarLetters}
                </span>
                <span className={styles.name} title={company.name}>
                    {company.name}
                </span>
                <IconButton onClick={closeModal}>
                    <CloseIcon
                        xmlns="http://www.w3.org/2000/svg"
                        height="24px"
                        viewBox="0 -960 960 960"
                        width="24px"
                        fill="black"
                    />
                </IconButton>
            </div>
            <div
                className={styles.progress}
                role="progressbar"
                aria-valuenow={Math.round(progress * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
            >
                <span
                    className={styles.progressFill}
                    style={{
                        width: `${Math.min(Math.max(progress, 0), 1) * 100}%`,
                    }}
                />
            </div>
        </header>
    );
};

export default Header;
