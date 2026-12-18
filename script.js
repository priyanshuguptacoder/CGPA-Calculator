const STORAGE_KEY = "nitj_cgpa_calculator_v2";

const GRADE_MAP = Object.freeze({
    S: 10,
    A: 9,
    B: 8,
    C: 7,
    D: 6,
    E: 5
});

const GRADE_OPTIONS = Object.keys(GRADE_MAP);

const SEMESTER_3_SUBJECTS = Object.freeze([
    { id: "sub1", name: "Data Structures and Algorithms", l: 3, t: 0, p: 0, credits: 3, type: "theory" },
    { id: "sub2", name: "Object Oriented Programming", l: 3, t: 0, p: 0, credits: 3, type: "theory" },
    { id: "sub3", name: "Computer Organization and Architecture", l: 3, t: 0, p: 0, credits: 3, type: "theory" },
    { id: "sub4", name: "Data Visualization for Product Design", l: 3, t: 1, p: 0, credits: 4, type: "theory" },
    { id: "sub5", name: "Probability and Statistics", l: 3, t: 1, p: 0, credits: 4, type: "theory" },
    { id: "sub6", name: "Data Structures and Algorithm Laboratory", l: 0, t: 0, p: 3, credits: 2, type: "lab" },
    { id: "sub7", name: "Object Oriented Programming Laboratory", l: 0, t: 0, p: 2, credits: 1, type: "lab" },
    { id: "sub8", name: "Computer Organization and Architecture Laboratory", l: 0, t: 0, p: 2, credits: 1, type: "lab" },
    { id: "sub9", name: "Data Visualization for Product Design Laboratory", l: 0, t: 0, p: 2, credits: 1, type: "lab" },
    { id: "sub10", name: "Business Economics and Financial Accounting", l: 3, t: 0, p: 0, credits: 3, type: "theory" }
]);

const TOTAL_SEMESTER_3_CREDITS = SEMESTER_3_SUBJECTS.reduce((sum, subject) => sum + subject.credits, 0);

const HISTORICAL_SEMESTER_CONFIG = Object.freeze([
    {
        key: "sem1",
        label: "Semester 1",
        cardId: "sem1Card",
        sgpaInputId: "sem1Sgpa",
        creditsInputId: "sem1Credits",
        errorId: "sem1Error",
        statusTagId: "sem1StatusTag",
        resultId: "sem1SgpaResult",
        metaId: "sem1Meta"
    },
    {
        key: "sem2",
        label: "Semester 2",
        cardId: "sem2Card",
        sgpaInputId: "sem2Sgpa",
        creditsInputId: "sem2Credits",
        errorId: "sem2Error",
        statusTagId: "sem2StatusTag",
        resultId: "sem2SgpaResult",
        metaId: "sem2Meta"
    }
]);

function formatCredits(value) {
    return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

function validateHistoricalSemester(sgpaRaw, creditsRaw, label, sgpaBadInput = false, creditsBadInput = false) {
    const trimmedSgpa = String(sgpaRaw ?? "").trim();
    const trimmedCredits = String(creditsRaw ?? "").trim();

    if (trimmedSgpa === "" && trimmedCredits === "" && !sgpaBadInput && !creditsBadInput) {
        return {
            status: "empty",
            sgpa: null,
            credits: null,
            error: "",
            sgpaInvalid: false,
            creditsInvalid: false
        };
    }

    const errors = [];
    let sgpaInvalid = false;
    let creditsInvalid = false;
    let parsedSgpa = null;
    let parsedCredits = null;

    if (sgpaBadInput) {
        sgpaInvalid = true;
        errors.push(`Enter a valid numeric SGPA for ${label}.`);
    } else if (trimmedSgpa === "") {
        sgpaInvalid = true;
        errors.push(`Enter ${label} SGPA (0 to 10).`);
    } else {
        const numericSgpa = Number(trimmedSgpa);
        if (!Number.isFinite(numericSgpa) || numericSgpa < 0 || numericSgpa > 10) {
            sgpaInvalid = true;
            errors.push("SGPA must be between 0 and 10.");
        } else {
            parsedSgpa = numericSgpa;
        }
    }

    if (creditsBadInput) {
        creditsInvalid = true;
        errors.push(`Enter valid numeric credits for ${label}.`);
    } else if (trimmedCredits === "") {
        creditsInvalid = true;
        errors.push(`Enter ${label} total credits (> 0).`);
    } else {
        const numericCredits = Number(trimmedCredits);
        if (!Number.isFinite(numericCredits) || numericCredits <= 0) {
            creditsInvalid = true;
            errors.push("Total credits must be greater than 0.");
        } else {
            parsedCredits = numericCredits;
        }
    }

    if (errors.length > 0) {
        return {
            status: "invalid",
            sgpa: null,
            credits: null,
            error: errors.join(" "),
            sgpaInvalid,
            creditsInvalid
        };
    }

    return {
        status: "valid",
        sgpa: parsedSgpa,
        credits: parsedCredits,
        error: "",
        sgpaInvalid: false,
        creditsInvalid: false
    };
}

function calculateSemester3(gradesById) {
    let completedCount = 0;
    let totalPoints = 0;

    for (const subject of SEMESTER_3_SUBJECTS) {
        const grade = gradesById[subject.id];
        if (grade && Object.prototype.hasOwnProperty.call(GRADE_MAP, grade)) {
            completedCount += 1;
            totalPoints += GRADE_MAP[grade] * subject.credits;
        }
    }

    const totalSubjects = SEMESTER_3_SUBJECTS.length;
    const isComplete = completedCount === totalSubjects;

    return {
        completedCount,
        totalSubjects,
        credits: TOTAL_SEMESTER_3_CREDITS,
        sgpa: isComplete ? totalPoints / TOTAL_SEMESTER_3_CREDITS : null,
        isComplete
    };
}

function calculateOverallCgpa(sem1, sem2, sem3) {
    if (
        sem1.status !== "valid" ||
        sem2.status !== "valid" ||
        !sem3.isComplete ||
        sem3.sgpa === null
    ) {
        return null;
    }

    const totalWeightedPoints =
        sem1.sgpa * sem1.credits +
        sem2.sgpa * sem2.credits +
        sem3.sgpa * sem3.credits;
    const totalCredits = sem1.credits + sem2.credits + sem3.credits;

    if (totalCredits <= 0) {
        return null;
    }

    return {
        cgpa: totalWeightedPoints / totalCredits,
        totalCredits
    };
}

function loadSavedState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return null;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

function saveState(state) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Ignore storage errors in restricted browsing modes.
    }
}

function clearSavedState() {
    try {
        localStorage.removeItem(STORAGE_KEY);
    } catch {
        // Ignore storage errors in restricted browsing modes.
    }
}

function initApp() {
    const subjectsListEl = document.getElementById("subjectsList");
    const totalCreditsLabelEl = document.getElementById("sem3TotalCreditsLabel");
    const progressTextEl = document.getElementById("sem3ProgressText");
    const progressBarEl = document.getElementById("sem3ProgressBar");
    const sem3SgpaResultEl = document.getElementById("sem3SgpaResult");
    const sem3MetaEl = document.getElementById("sem3Meta");
    const overallCgpaResultEl = document.getElementById("overallCgpaResult");
    const overallCgpaMetaEl = document.getElementById("overallCgpaMeta");
    const totalCreditsValueEl = document.getElementById("totalCreditsValue");
    const resetSem3Btn = document.getElementById("resetSem3Btn");
    const resetAllBtn = document.getElementById("resetAllBtn");

    totalCreditsLabelEl.textContent = `${TOTAL_SEMESTER_3_CREDITS} Credits Total`;

    const subjectSelects = new Map();
    const subjectRows = new Map();

    function renderSemester3Subjects() {
        const fragment = document.createDocumentFragment();

        for (const subject of SEMESTER_3_SUBJECTS) {
            const row = document.createElement("div");
            row.className = `subject-row ${subject.type === "lab" ? "is-lab" : "is-theory"}`;

            const info = document.createElement("div");
            info.className = "subject-info";

            const label = document.createElement("label");
            label.className = "subject-title";
            label.htmlFor = subject.id;
            label.textContent = subject.name;

            const tags = document.createElement("div");
            tags.className = "subject-tags";

            const typeBadge = document.createElement("span");
            typeBadge.className = `type-badge ${subject.type === "lab" ? "is-lab" : "is-theory"}`;
            typeBadge.textContent = subject.type === "lab" ? "Lab" : "Theory";

            const ltp = document.createElement("span");
            ltp.className = "ltp-text";
            ltp.textContent = `L-T-P: ${subject.l}-${subject.t}-${subject.p}`;

            tags.append(typeBadge, ltp);
            info.append(label, tags);

            const creditBadge = document.createElement("span");
            creditBadge.className = "credit-badge";
            creditBadge.textContent = `${subject.credits} ${subject.credits === 1 ? "Credit" : "Credits"}`;

            const select = document.createElement("select");
            select.id = subject.id;
            select.className = "grade-select";
            select.setAttribute("aria-label", `${subject.name} grade`);

            const placeholderOption = document.createElement("option");
            placeholderOption.value = "";
            placeholderOption.textContent = "Select Grade";
            select.appendChild(placeholderOption);

            for (const grade of GRADE_OPTIONS) {
                const option = document.createElement("option");
                option.value = grade;
                option.textContent = `${grade} (${GRADE_MAP[grade]})`;
                select.appendChild(option);
            }

            row.append(info, creditBadge, select);
            fragment.appendChild(row);

            subjectSelects.set(subject.id, select);
            subjectRows.set(subject.id, row);
        }

        subjectsListEl.replaceChildren(fragment);
    }

    function readCurrentGrades() {
        const grades = {};
        for (const subject of SEMESTER_3_SUBJECTS) {
            const select = subjectSelects.get(subject.id);
            grades[subject.id] = select ? select.value : "";
        }
        return grades;
    }

    function readHistoricalInputs() {
        const data = {};
        for (const config of HISTORICAL_SEMESTER_CONFIG) {
            const sgpaInput = document.getElementById(config.sgpaInputId);
            const creditsInput = document.getElementById(config.creditsInputId);
            data[config.key] = {
                sgpa: sgpaInput.value,
                credits: creditsInput.value
            };
        }
        return data;
    }

    function persistCurrentState() {
        const historical = readHistoricalInputs();
        saveState({
            sem1: historical.sem1,
            sem2: historical.sem2,
            sem3Grades: readCurrentGrades()
        });
    }

    function restoreState() {
        const saved = loadSavedState();
        if (!saved) {
            return;
        }

        for (const config of HISTORICAL_SEMESTER_CONFIG) {
            const semSaved = saved[config.key];
            if (semSaved && typeof semSaved === "object") {
                const sgpaInput = document.getElementById(config.sgpaInputId);
                const creditsInput = document.getElementById(config.creditsInputId);
                if (typeof semSaved.sgpa === "string") {
                    sgpaInput.value = semSaved.sgpa;
                }
                if (typeof semSaved.credits === "string") {
                    creditsInput.value = semSaved.credits;
                }
            }
        }

        if (saved.sem3Grades && typeof saved.sem3Grades === "object") {
            for (const subject of SEMESTER_3_SUBJECTS) {
                const savedGrade = saved.sem3Grades[subject.id];
                const select = subjectSelects.get(subject.id);
                if (select && typeof savedGrade === "string" && Object.prototype.hasOwnProperty.call(GRADE_MAP, savedGrade)) {
                    select.value = savedGrade;
                }
            }
        }
    }

    function updateHistoricalUI(config, result) {
        const cardEl = document.getElementById(config.cardId);
        const sgpaInput = document.getElementById(config.sgpaInputId);
        const creditsInput = document.getElementById(config.creditsInputId);
        const errorEl = document.getElementById(config.errorId);
        const statusTagEl = document.getElementById(config.statusTagId);
        const resultEl = document.getElementById(config.resultId);
        const metaEl = document.getElementById(config.metaId);

        sgpaInput.classList.toggle("input-invalid", result.sgpaInvalid);
        creditsInput.classList.toggle("input-invalid", result.creditsInvalid);
        cardEl.classList.toggle("has-error", result.status === "invalid");
        errorEl.textContent = result.error;

        statusTagEl.classList.remove("is-valid", "is-invalid");
        if (result.status === "valid") {
            statusTagEl.textContent = "Valid";
            statusTagEl.classList.add("is-valid");
            resultEl.textContent = result.sgpa.toFixed(2);
            resultEl.classList.add("is-ready");
            metaEl.textContent = `${formatCredits(result.credits)} credits`;
        } else if (result.status === "invalid") {
            statusTagEl.textContent = "Invalid";
            statusTagEl.classList.add("is-invalid");
            resultEl.textContent = "--";
            resultEl.classList.remove("is-ready");
            metaEl.textContent = "Check inputs";
        } else {
            statusTagEl.textContent = "Pending";
            resultEl.textContent = "--";
            resultEl.classList.remove("is-ready");
            metaEl.textContent = "Not entered";
        }
    }

    function updateAll() {
        const historicalResults = {};
        for (const config of HISTORICAL_SEMESTER_CONFIG) {
            const sgpaInput = document.getElementById(config.sgpaInputId);
            const creditsInput = document.getElementById(config.creditsInputId);
            const result = validateHistoricalSemester(
                sgpaInput.value,
                creditsInput.value,
                config.label,
                Boolean(sgpaInput.validity && sgpaInput.validity.badInput),
                Boolean(creditsInput.validity && creditsInput.validity.badInput)
            );
            historicalResults[config.key] = result;
            updateHistoricalUI(config, result);
        }

        const grades = readCurrentGrades();
        for (const subject of SEMESTER_3_SUBJECTS) {
            const select = subjectSelects.get(subject.id);
            const row = subjectRows.get(subject.id);
            const hasValue = Boolean(select && select.value);
            if (select) {
                select.classList.toggle("has-value", hasValue);
            }
            if (row) {
                row.classList.toggle("is-selected", hasValue);
            }
        }

        const sem3Result = calculateSemester3(grades);
        const progressPercent = (sem3Result.completedCount / sem3Result.totalSubjects) * 100;
        progressTextEl.textContent = `${sem3Result.completedCount}/${sem3Result.totalSubjects} subjects completed`;
        progressBarEl.style.width = `${progressPercent}%`;

        if (sem3Result.isComplete && sem3Result.sgpa !== null) {
            sem3SgpaResultEl.textContent = sem3Result.sgpa.toFixed(2);
            sem3SgpaResultEl.classList.add("is-ready");
            sem3MetaEl.textContent = `${sem3Result.credits} credits`;
        } else {
            sem3SgpaResultEl.textContent = "--";
            sem3SgpaResultEl.classList.remove("is-ready");
            sem3MetaEl.textContent = `${sem3Result.completedCount}/${sem3Result.totalSubjects} subjects completed`;
        }

        const sem1 = historicalResults.sem1;
        const sem2 = historicalResults.sem2;
        const overall = calculateOverallCgpa(sem1, sem2, sem3Result);

        let completedCredits = 0;
        let hasAnyCompletedSemester = false;
        if (sem1.status === "valid") {
            completedCredits += sem1.credits;
            hasAnyCompletedSemester = true;
        }
        if (sem2.status === "valid") {
            completedCredits += sem2.credits;
            hasAnyCompletedSemester = true;
        }
        if (sem3Result.isComplete) {
            completedCredits += sem3Result.credits;
            hasAnyCompletedSemester = true;
        }

        totalCreditsValueEl.textContent = hasAnyCompletedSemester ? formatCredits(completedCredits) : "--";

        if (overall) {
            overallCgpaResultEl.textContent = overall.cgpa.toFixed(2);
            overallCgpaResultEl.classList.add("is-ready");
            overallCgpaMetaEl.textContent = `Weighted across ${formatCredits(overall.totalCredits)} total credits`;
        } else {
            overallCgpaResultEl.textContent = "--";
            overallCgpaResultEl.classList.remove("is-ready");

            const missingParts = [];
            if (sem1.status !== "valid") {
                missingParts.push("Semester 1");
            }
            if (sem2.status !== "valid") {
                missingParts.push("Semester 2");
            }
            if (!sem3Result.isComplete) {
                missingParts.push("Semester 3");
            }
            overallCgpaMetaEl.textContent = `Complete ${missingParts.join(", ")} to calculate`;
        }
    }

    function resetSemester3Grades() {
        for (const select of subjectSelects.values()) {
            select.value = "";
        }
        persistCurrentState();
        updateAll();
    }

    function resetAllInputs() {
        for (const config of HISTORICAL_SEMESTER_CONFIG) {
            document.getElementById(config.sgpaInputId).value = "";
            document.getElementById(config.creditsInputId).value = "";
        }
        for (const select of subjectSelects.values()) {
            select.value = "";
        }
        clearSavedState();
        updateAll();
    }

    renderSemester3Subjects();
    restoreState();
    updateAll();

    for (const config of HISTORICAL_SEMESTER_CONFIG) {
        const sgpaInput = document.getElementById(config.sgpaInputId);
        const creditsInput = document.getElementById(config.creditsInputId);

        const handleHistoricalChange = () => {
            persistCurrentState();
            updateAll();
        };

        sgpaInput.addEventListener("input", handleHistoricalChange);
        creditsInput.addEventListener("input", handleHistoricalChange);
    }

    subjectsListEl.addEventListener("change", (event) => {
        if (event.target && event.target.classList.contains("grade-select")) {
            persistCurrentState();
            updateAll();
        }
    });

    resetSem3Btn.addEventListener("click", resetSemester3Grades);
    resetAllBtn.addEventListener("click", resetAllInputs);
}

if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", initApp);
}

if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        GRADE_MAP,
        SEMESTER_3_SUBJECTS,
        TOTAL_SEMESTER_3_CREDITS,
        validateHistoricalSemester,
        calculateSemester3,
        calculateOverallCgpa,
        formatCredits
    };
}
