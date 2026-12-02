import { Fragment } from "react"
import { experiences } from "../data/experiences"
import { useLanguage } from "../i18n/languageContext"
import { localize } from "../i18n/translations"

export function ExperienceList() {
    const { language } = useLanguage()

    return (
        <div className="container-experience">
            {experiences.map((experience, index) => {
                const title = <h3>{localize(experience.title, language)}</h3>

                return (
                    <Fragment key={index}>
                        {index > 0 && <hr />}
                        <div>
                            {experience.url ? (
                                <a className="title-company-experience" href={experience.url} target="_blank" rel="noopener">
                                    {title}
                                </a>
                            ) : (
                                title
                            )}
                            <p className="company-period">{localize(experience.period, language)}</p>
                            <p className="company-description">{localize(experience.description, language)}</p>
                            <ul>
                                {experience.highlights.map((highlight, highlightIndex) => (
                                    <li key={highlightIndex}>{localize(highlight, language)}</li>
                                ))}
                            </ul>
                        </div>
                    </Fragment>
                )
            })}
        </div>
    )
}
