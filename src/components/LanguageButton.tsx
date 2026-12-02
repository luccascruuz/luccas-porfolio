import type { Ref } from "react"
import { useLanguage } from "../i18n/languageContext"
import flagBrazil from "../assets/flag-brazil.png"
import flagUnitedStates from "../assets/flag-united-states.png"

type LanguageButtonProps = {
    onClick: () => void
    flagRef?: Ref<HTMLImageElement>
}

/** Shows the flag of the other language */
export function LanguageButton({ onClick, flagRef }: LanguageButtonProps) {
    const { language, t } = useLanguage()

    return (
        <button className="button-language" onClick={onClick}>
            <img
                ref={flagRef}
                className="flag"
                draggable={false}
                src={language === "pt" ? flagUnitedStates : flagBrazil}
                alt={t("switchLanguage")}
            />
        </button>
    )
}
