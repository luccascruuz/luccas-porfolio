import { projects } from "../data/projects"
import { useLanguage } from "../i18n/languageContext"
import { localize } from "../i18n/translations"

export function ProjectList() {
    const { language } = useLanguage()

    return (
        <div className="container-projects">
            {projects.map((project) => (
                <a
                    key={project.url}
                    className="project-github"
                    href={project.url}
                    target="_blank"
                    rel="noopener"
                >
                    <h3>{localize(project.title, language)}</h3>
                    <p>{localize(project.description, language)}</p>
                </a>
            ))}
        </div>
    )
}
