/**
 * Timetable Generator Logic
 * Is file mein timetable banane ka poora logic hai.
 * Ise user ki zarooraton ke hisaab se aache se banaya gaya hai.
 * Ismein clashes, lecture distribution, aur sabhi sections ke liye barabari ka dhyan rakha gaya hai.
 */

// Global variable, abhi iska use nahi ho raha hai, par future ke liye rakha hai.
let currentTimetableData = null;

/**
 * Page load hone par generator ko initialize karta hai.
 * @param {string} type - Generator ka type ('course' ya 'class').
 */
function initializeGenerator(type) {
    // Form submit event listener ko set karta hai.
    const form = document.getElementById('courseForm');
    if (form) {
        form.addEventListener('submit', handleTimetableGeneration);
    }
    // Break toggle ke liye functionality set karta hai.
    setupBreakToggle();
    // Shuruaat mein ek subject field add karta hai.
    addInitialSubject();
}

/**
 * Break options ko show/hide karne ke liye toggle functionality set karta hai.
 */
function setupBreakToggle() {
    const breakEnabled = document.getElementById('breakEnabled');
    const breakOptions = document.getElementById('breakOptions');
    if (breakEnabled && breakOptions) {
        // Checkbox change hone par event listener lagata hai.
        breakEnabled.addEventListener('change', function() {
            breakOptions.style.display = this.checked ? 'block' : 'none';
        });
        // Page load par initial state set karta hai.
        breakOptions.style.display = breakEnabled.checked ? 'block' : 'none';
    }
}

/**
 * [UPDATED] Form mein naya subject add karne ke liye function.
 * Lab duration dropdown mein 'Single Duration' option add kiya gaya hai.
 */
function addSubject() {
    const container = document.getElementById('subjectsList');
    if (!container) return;

    const subjectCount = container.children.length;
    const subjectDiv = document.createElement('div');
    subjectDiv.className = 'subject-item mb-3 p-3 border rounded animate-slide-up';
    // Naye subject ka HTML content.
    subjectDiv.innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-2">
            <h6 class="mb-0">Subject ${subjectCount + 1}</h6>
            <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeSubject(this)">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <div class="row g-2">
            <div class="col-md-6">
                <label class="form-label">Subject Code</label>
                <input type="text" class="form-control subject-code" placeholder="e.g., CS101" required>
            </div>
            <div class="col-md-6">
                <label class="form-label">Subject Name</label>
                <input type="text" class="form-control subject-name" placeholder="e.g., Data Structures" required>
            </div>
        </div>
        <div class="mt-2">
            <label class="form-label">Teachers</label>
            <div class="teachers-list">
                <div class="input-group mb-2">
                    <input type="text" class="form-control teacher-input" placeholder="Teacher Name" required>
                    <button type="button" class="btn btn-outline-danger" onclick="removeTeacher(this)">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <button type="button" class="btn btn-outline-primary btn-sm" onclick="addTeacherToSubject(this)">
                <i class="fas fa-plus me-1"></i>Add Teacher
            </button>
        </div>
        <div class="row g-2 mt-2">
            <div class="col-md-12">
                <label class="form-label">Priority</label>
                <select class="form-select subject-priority">
                    <option value="normal" selected>Normal</option>
                    <option value="high">High</option>
                </select>
            </div>
        </div>
        <div class="mt-3">
            <div class="form-check form-switch">
                <input class="form-check-input lab-checkbox" type="checkbox" onchange="toggleLabOptions(this)">
                <label class="form-check-label">Lab Subject</label>
            </div>
            <div class="lab-options mt-2" style="display: none;">
                <label class="form-label">Lab Duration</label>
                <select class="form-select lab-duration">
                    <option value="single">Single Duration (1 period)</option>
                    <option value="double" selected>Double Duration (2 consecutive periods)</option>
                </select>
            </div>
        </div>
    `;
    container.appendChild(subjectDiv);
}

/**
 * Agar koi subject nahi hai to ek initial subject add karta hai.
 */
function addInitialSubject() {
    const container = document.getElementById('subjectsList');
    if (container && container.children.length === 0) {
        addSubject();
    }
}

/**
 * Subject ko form se remove karta hai.
 * @param {HTMLElement} button - Remove button jise click kiya gaya.
 */
function removeSubject(button) {
    const subjectDiv = button.closest('.subject-item');
    subjectDiv.remove();
    updateSubjectNumbers();
}

/**
 * Subject numbers ko update karta hai jab koi subject remove hota hai.
 */
function updateSubjectNumbers() {
    const subjects = document.querySelectorAll('.subject-item h6');
    subjects.forEach((header, index) => {
        header.textContent = `Subject ${index + 1}`;
    });
}

/**
 * Ek subject mein naya teacher add karta hai.
 * @param {HTMLElement} button - Add Teacher button.
 */
function addTeacherToSubject(button) {
    const teachersList = button.previousElementSibling;
    const newTeacher = document.createElement('div');
    newTeacher.className = 'input-group mb-2';
    newTeacher.innerHTML = `
        <input type="text" class="form-control teacher-input" placeholder="Teacher Name" required>
        <button type="button" class="btn btn-outline-danger" onclick="removeTeacher(this)">
            <i class="fas fa-trash"></i>
        </button>
    `;
    teachersList.appendChild(newTeacher);
}

/**
 * Teacher ko subject se remove karta hai.
 * @param {HTMLElement} button - Remove button.
 */
function removeTeacher(button) {
    const teacherDiv = button.closest('.input-group');
    const teachersList = teacherDiv.parentNode;
    // Yakeen karta hai ki kam se kam ek teacher ho.
    if (teachersList.children.length <= 1) {
        showToast('Har subject ke liye kam se kam ek teacher zaroori hai.');
        return;
    }
    teacherDiv.remove();
}

/**
 * Lab options ko show/hide karta hai.
 * @param {HTMLInputElement} checkbox - Lab checkbox.
 */
function toggleLabOptions(checkbox) {
    const labOptions = checkbox.closest('.subject-item').querySelector('.lab-options');
    labOptions.style.display = checkbox.checked ? 'block' : 'none';
}

/**
 * Form se saara data collect karta hai aur ek object mein return karta hai.
 * @returns {object|null} - Form data object ya null agar validation fail hota hai.
 */
function collectFormData() {
    // Helper functions to safely get form values.
    const safeValue = (id, defaultValue = '') => document.getElementById(id) ? document.getElementById(id).value.trim() : defaultValue;
    const safeInt = (id, defaultValue = 0) => document.getElementById(id) ? parseInt(document.getElementById(id).value, 10) : defaultValue;
    const safeCheck = (id, defaultValue = false) => document.getElementById(id) ? document.getElementById(id).checked : defaultValue;

    const data = {
        numberOfSections: safeInt('numberOfSections', 1),
        workingDays: safeInt('workingDays', 5),
        maxLecturePeriods: safeInt('maxHoursPerDay', 6),
        freeLectures: safeInt('freeLectures', 0),
        breakEnabled: safeCheck('breakEnabled'),
        breakStart: safeCheck('breakEnabled') ? safeInt('breakStart') : null,
        startTime: safeValue('startTime', '09:00'),
        lectureDuration: safeInt('lectureDuration', 50),
        breakDurationMinutes: safeCheck('breakEnabled') ? safeInt('breakDuration', 30) : 0,
        subjects: []
    };
    data.periodsPerDay = data.breakEnabled ? data.maxLecturePeriods + 1 : data.maxLecturePeriods;
    data.breakStart = data.breakStart !== null ? data.breakStart - 1 : null;

    const subjectItems = document.querySelectorAll('.subject-item');
    if (subjectItems.length === 0) {
        showToast('Kripya kam se kam ek subject add karein.');
        return null;
    }

    for (const item of subjectItems) {
        const teachers = Array.from(item.querySelectorAll('.teacher-input'))
            .map(input => input.value.trim())
            .filter(Boolean);

        if (teachers.length === 0) {
            showToast('Kripya sabhi subjects ke liye kam se kam ek teacher ka naam dein.');
            return null;
        }

        const isLab = item.querySelector('.lab-checkbox').checked;
        data.subjects.push({
            code: item.querySelector('.subject-code').value.trim(),
            name: item.querySelector('.subject-name').value.trim(),
            teachers,
            priority: item.querySelector('.subject-priority').value,
            isLab,
            labDuration: isLab ? (item.querySelector('.lab-duration').value === 'double' ? 2 : 1) : 1
        });
    }
    return data;
}

/**
 * [UPDATED] Har section ke liye lectures ka ek fixed aur barabar distribution plan banata hai.
 * - Sabhi labs ke liye lectures ki barabar sankhya sunishchit karta hai.
 * - Free lectures ko theek se handle karta hai.
 * @param {object} data - Form se collect kiya gaya data.
 * @returns {object} - Subjects aur unke lecture counts ka object.
 */
function createFixedLectureDistribution(data) {
    const totalSlots = data.workingDays * data.maxLecturePeriods;
    let availableSlots = totalSlots - data.freeLectures;
    const distribution = {};
    let totalPriorityWeight = 0;

    const labs = data.subjects.filter(s => s.isLab);
    const theories = data.subjects.filter(s => !s.isLab);

    // Calculate total priority weight for all subjects
    data.subjects.forEach(subject => {
        totalPriorityWeight += subject.priority === 'high' ? 1.5 : 1.0;
    });

    if (totalPriorityWeight === 0) {
        distribution._freeLectures = totalSlots;
        return distribution;
    }

    let subjectAllocations = [];
    let allocatedSlots = 0;

    // Distribute slots based on priority
    data.subjects.forEach(subject => {
        const priorityWeight = subject.priority === 'high' ? 1.5 : 1.0;
        const exactAllocation = (availableSlots * priorityWeight) / totalPriorityWeight;
        let baseAllocation = Math.floor(exactAllocation);

        // Ensure lab allocation is a multiple of its duration
        baseAllocation = Math.floor(baseAllocation / subject.labDuration) * subject.labDuration;

        subjectAllocations.push({
            subject,
            total: baseAllocation,
            fraction: exactAllocation - baseAllocation
        });
        allocatedSlots += baseAllocation;
    });

    // Distribute remaining slots based on fractional part
    let remainingSlots = availableSlots - allocatedSlots;
    subjectAllocations.sort((a, b) => b.fraction - a.fraction);

    let subjectIndex = 0;
    while (remainingSlots > 0) {
        const current = subjectAllocations[subjectIndex % subjectAllocations.length];
        const increment = current.subject.labDuration; // Labs increment by their duration

        if (remainingSlots >= increment) {
            current.total += increment;
            remainingSlots -= increment;
        }
        subjectIndex++;
        // Break loop if it runs too many times to prevent infinite loops
        if (subjectIndex > subjectAllocations.length * 5) break;
    }

    // [NEW] Equalize lab lecture counts
    if (labs.length > 1) {
        const labAllocations = subjectAllocations.filter(a => a.subject.isLab);
        let totalLabSlots = labAllocations.reduce((sum, alloc) => sum + alloc.total, 0);

        // Find the average number of sessions for labs and round down to nearest multiple
        const avgSessions = Math.floor(
            labAllocations.reduce((sum, alloc) => sum + (alloc.total / alloc.subject.labDuration), 0) / labs.length
        );

        let rebalancedLabSlots = 0;
        labAllocations.forEach(alloc => {
            const newTotal = avgSessions * alloc.subject.labDuration;
            alloc.total = newTotal;
            rebalancedLabSlots += newTotal;
        });

        // Add any surplus slots back to the remaining pool
        remainingSlots += (totalLabSlots - rebalancedLabSlots);
    }
    
    // Redistribute any surplus slots (from lab equalization) to theory subjects
    if (remainingSlots > 0) {
       const theoryAllocations = subjectAllocations.filter(a => !a.subject.isLab);
       theoryAllocations.sort((a, b) => b.fraction - a.fraction);
       let theoryIndex = 0;
       while (remainingSlots > 0 && theoryAllocations.length > 0) {
           const current = theoryAllocations[theoryIndex % theoryAllocations.length];
           current.total += 1;
           remainingSlots -= 1;
           theoryIndex++;
       }
    }

    subjectAllocations.forEach(alloc => {
        distribution[alloc.subject.name] = {
            total: alloc.total,
            subject: alloc.subject
        };
    });

    distribution._freeLectures = data.freeLectures;
    return distribution;
}


/**
 * [FINAL VERSION] Sabhi sections ke liye timetable generate karne wala main function.
 * Yeh function ek advanced 3-step balancing system ka use karta hai jo free lectures
 * ka barabar distribution sunishchit karta hai.
 *
 * @param {object} data - Form data.
 * @returns {object} - Generated timetable data.
 */
function generateMultipleSectionTimetables(data) {
    let globalSchedule = {};
    let draftSections = [];

    // ----- STEP 1: DRAFT GENERATION -----
    // Har section ke liye ek draft timetable generate karo, taaki hum unavoidable khali slots ka pata laga sakein.
    const draftData = { ...data, freeLectures: 0 };
    const fixedLectureDistribution = createFixedLectureDistribution(draftData);

    for (let sectionNum = 1; sectionNum <= data.numberOfSections; sectionNum++) {
        const sectionData = { ...draftData, className: `Section ${String.fromCharCode(64 + sectionNum)}` };
        // Har section ke liye ek fresh global schedule copy ka use karo taaki woh ek dusre ko influence na karein
        // ...inside generateMultipleSectionTimetables function
        const result = generateSingleTimetable(sectionData, JSON.parse(JSON.stringify(globalSchedule)), sectionNum, fixedLectureDistribution);
// ...rest of the code
        draftSections.push(result);
        // Main global schedule ko update karo
        result.timetableGrid.forEach((periodSlots, period) => {
            periodSlots.forEach((cell, day) => {
                if (cell && cell.teacher) {
                    globalSchedule[`${cell.teacher}_${day}_${period}`] = sectionNum;
                }
            });
        });
    }

    // ----- STEP 2: CALCULATE & BALANCE FREE LECTURES -----
    // Ab sabhi sections mein free lectures ko aapsi "give and take" se balance karo.

    // User ke original input ko total free slots mein jodo.
    let totalFreeSlotsNeeded = (data.freeLectures * data.numberOfSections);

    // Drafts se unavoidable free slots gino.
    draftSections.forEach(section => {
        section.timetableGrid.flat().forEach(cell => {
            if (cell === null) {
                totalFreeSlotsNeeded++;
            }
        });
    });

    const baseFreePerSection = Math.floor(totalFreeSlotsNeeded / data.numberOfSections);
    let extraFreeSlots = totalFreeSlotsNeeded % data.numberOfSections;

    let freedUpLecturesPool = []; // Lectures jo free period banane ke liye hataye gaye.

    // Balance loop 1: Jin sections mein kam free slots hain, unse lectures hata kar free slots banao.
    draftSections.forEach((section, sectionIdx) => {
        let currentFreeCount = section.timetableGrid.flat().filter(c => c === null).length;
        const targetFreeCount = baseFreePerSection + (sectionIdx < extraFreeSlots ? 1 : 0);

        if (currentFreeCount < targetFreeCount) {
            let slotsToFree = targetFreeCount - currentFreeCount;
            let removableLectures = [];
            section.timetableGrid.forEach((periodSlots, period) => {
                periodSlots.forEach((cell, day) => {
                    if (cell && !cell.isLab && !cell.isBreak && cell.subject) {
                        const subjectDetails = data.subjects.find(s => s.name === cell.subject);
                        if (subjectDetails && subjectDetails.priority === 'normal') {
                            removableLectures.push({ day, period, cell });
                        }
                    }
                });
            });

            // Sabse kam important lectures ko remove karo.
            removableLectures.sort(() => Math.random() - 0.5); // Randomize for fairness
            for (let i = 0; i < slotsToFree && i < removableLectures.length; i++) {
                const { day, period, cell } = removableLectures[i];
                // Is lecture ko pool mein add karo
                // NOTE: We push a shallow copy of the cell to avoid accidental mutation references
                freedUpLecturesPool.push(Object.assign({}, cell));
                // Teacher ko global schedule se free karo
                delete globalSchedule[`${cell.teacher}_${day}_${period}`];
                // Grid mein is slot ko khali (null) mark karo
                section.timetableGrid[period][day] = null;
            }
        }
    });

    // Balance loop 2: Jin sections mein zyada free slots hain, unhe pool se lecture dekar bharo.
    // ---------- IMPORTANT FIX HERE ----------
    // Jab pool se lecture kisi section mein place kar rahe hain, ensure karein ki agar
    // us section mein pehle se wahi subject kisi teacher se assigned ho to hum ussi teacher
    // ka lecture hi wahan place karein. Isse ek section mein ek subject multiple teachers se nahi padhwaya jayega.
    draftSections.forEach((section, sectionIdx) => {
        let currentFreeCount = section.timetableGrid.flat().filter(c => c === null).length;
        const targetFreeCount = baseFreePerSection + (extraFreeSlots > 0 ? 1 : 0);
        if (extraFreeSlots > 0) extraFreeSlots--;

        if (currentFreeCount > targetFreeCount) {
            let slotsToFill = currentFreeCount - targetFreeCount;
            for (let day = 0; day < section.workingDays && slotsToFill > 0; day++) {
                for (let period = 0; period < section.periodsPerDay && slotsToFill > 0; period++) {
                    if (section.timetableGrid[period][day] === null) {
                        // Is khali slot ko bharne ke liye pool se ek valid lecture dhoondo
                        for (let i = 0; i < freedUpLecturesPool.length; i++) {
                            const poolCell = freedUpLecturesPool[i];
                            // poolCell likely has fields: subject (string), subjectCode, teacher, isLab, duration
                            // Build a lecture object compatible with isValidSlot/placeLecture
                            const lectureObj = {
                                subject: { name: poolCell.subject || '', code: poolCell.subjectCode || '' },
                                teacher: poolCell.teacher,
                                isLab: !!poolCell.isLab,
                                duration: poolCell.duration || 1,
                                isFree: false
                            };

                            // Check: does this section already have same subject assigned with a different teacher?
                            const existing = section.timetableGrid.flat().find(c => c && c.subject === lectureObj.subject.name);
                            if (existing && existing.teacher && existing.teacher !== lectureObj.teacher) {
                                // Agar existing teacher different hai, toh is pool lecture ko skip karo (taaki same subject ke liye multiple teacher na ho)
                                continue;
                            }

                            // Check teacher availability in global schedule AND slot validity (duration, consecutive etc.)
                            if (!globalSchedule[`${lectureObj.teacher}_${day}_${period}`] && isValidSlot(section.timetableGrid, lectureObj, day, period, globalSchedule, section)) {
                                // Place lecture properly using placeLecture (so durations, global schedule updates etc. happen)
                                placeLecture(section.timetableGrid, lectureObj, day, period, globalSchedule, sectionIdx + 1);
                                // Remove this lecture from pool
                                freedUpLecturesPool.splice(i, 1);
                                slotsToFill--;
                                break; // move to next free slot
                            }
                        }
                    }
                }
            }
        }
    });

    // ----- STEP 3: FINALIZATION -----
    // Sabhi bache hue null slots ko final "Free" period ke roop mein mark karo.
    draftSections.forEach(section => {
        section.timetableGrid.forEach((periodSlots, period) => {
            periodSlots.forEach((cell, day) => {
                if (cell === null) {
                    section.timetableGrid[period][day] = { isFree: true, subject: '', duration: 1 };
                }
            });
        });
    });

    return { ...data, sections: draftSections };
}

/**
 * [UPDATED] Ek single section ke liye timetable generate karta hai.
 * Is version mein placement logic ko poori tarah se badal diya gaya hai taaki yeh sunishchit ho sake ki
 * sabhi lectures aur free periods theek se aur barabari se place hon.
 * @param {object} data - Section-specific data.
 * @param {object} globalSchedule - Sabhi sections ka combined schedule.
 * @param {number} sectionNum - Current section number.
 * @param {object} lectureDistribution - Fixed lecture plan.
 * @returns {object} - Generated timetable for one section.
 */
function generateSingleTimetable(data, globalSchedule, sectionNum, lectureDistribution) {
    const { workingDays, periodsPerDay, breakEnabled, breakStart } = data;
    const grid = Array.from({ length: periodsPerDay }, () => Array(workingDays).fill(null));

    // 1. Break ko grid mein set karo
    if (breakEnabled && breakStart !== null) {
        for (let day = 0; day < workingDays; day++) {
            grid[breakStart][day] = { subject: 'BREAK', isBreak: true };
        }
    }

    // 2. Place karne ke liye sabhi lectures ki list banao
    const lecturesToPlace = [];
    Object.values(lectureDistribution).forEach(dist => {
        if (!dist.subject) return;
        const subject = dist.subject;
        const teacher = subject.teachers[(sectionNum - 1) % subject.teachers.length];
        // Har lecture session ko alag se add karo
        for (let i = 0; i < dist.total / subject.labDuration; i++) {
            lecturesToPlace.push({
                subject,
                teacher,
                isLab: subject.isLab,
                duration: subject.labDuration,
                isFree: false
            });
        }
    });

    // 3. Nirdharit free lectures ko list mein add karo
    for (let i = 0; i < (lectureDistribution._freeLectures || 0); i++) {
        lecturesToPlace.push({ isFree: true, duration: 1 });
    }

    // 4. Sabse pehle Labs aur High Priority subjects ko place karne ke liye sort karo
    lecturesToPlace.sort((a, b) => {
        const aScore = (a.isLab ? 100 : 0) + (a.subject && a.subject.priority === 'high' ? 10 : 0);
        const bScore = (b.isLab ? 100 : 0) + (b.subject && b.subject.priority === 'high' ? 10 : 0);
        return bScore - aScore;
    });

    // 5. Saare available slots ki ek shuffled list banao
    const availableSlots = [];
    for (let day = 0; day < workingDays; day++) {
        for (let period = 0; period < periodsPerDay; period++) {
            if (grid[period][day] === null) {
                availableSlots.push({ day, period });
            }
        }
    }
    // Fisher-Yates shuffle algorithm for randomness
    for (let i = availableSlots.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [availableSlots[i], availableSlots[j]] = [availableSlots[j], availableSlots[i]];
    }

    let hasEmptySlots = false;

    // 6. Har lecture ko ek-ek karke available slots mein place karo
    for (const lecture of lecturesToPlace) {
        let placed = false;
        for (let i = 0; i < availableSlots.length; i++) {
            const { day, period } = availableSlots[i];
            
            if (isValidSlot(grid, lecture, day, period, globalSchedule, data)) {
                placeLecture(grid, lecture, day, period, globalSchedule, sectionNum);
                placed = true;
                
                // Jo slots use ho gaye unhe available list se हटा do
                const slotsToRemove = [];
                for (let j = 0; j < lecture.duration; j++) {
                    slotsToRemove.push({ day, period: period + j });
                }
                
                // This is a slightly inefficient way to remove items, but clear and effective
                const remainingSlots = availableSlots.filter(s => 
                    !slotsToRemove.some(r => r.day === s.day && r.period === s.period)
                );
                // The current slot has been used, so we "remove" it by continuing with the filtered list
                // for the next lecture. The simplest way is to splice the original array.
                availableSlots.splice(i, 1);
                if(lecture.duration > 1) {
                    // Also remove the next slot for double period labs
                    const nextSlotIndex = availableSlots.findIndex(s => s.day === day && s.period === period + 1);
                    if(nextSlotIndex > -1) {
                         availableSlots.splice(nextSlotIndex, 1);
                    }
                }

                break; // Agle lecture par jao
            }
        }
        if (!placed) {
            hasEmptySlots = true; // Agar koi subject place nahi ho paya toh flag set karo
        }
    }

    // [FALLBACK] Agar free lectures 0 the, aur fir bhi koi slot khali reh gaya,
    // toh usse high-priority subject se bharne ki koshish karo
    if (data.freeLectures === 0 && hasEmptySlots) {
        // This logic is a fallback and with the new placement strategy, is less likely to be needed
        // but is kept for robustness.
        const highPrioritySubjects = data.subjects
            .filter(s => s.priority === 'high')
            .map(subject => ({
                subject,
                teacher: subject.teachers[(sectionNum - 1) % subject.teachers.length],
                isLab: subject.isLab,
                duration: subject.labDuration,
            }));

        if (highPrioritySubjects.length > 0) {
            for (let day = 0; day < workingDays; day++) {
                for (let period = 0; period < periodsPerDay; period++) {
                    if (grid[period][day] === null) { // Khali slot dhoondo
                        for (const lecture of highPrioritySubjects) {
                            if (isValidSlot(grid, lecture, day, period, globalSchedule, data)) {
                                placeLecture(grid, lecture, day, period, globalSchedule, sectionNum);
                                break;
                            }
                        }
                    }
                }
            }
        }
    }

    return { ...data, timetableGrid: grid, hasEmptySlots };
}


/**
 * [UPDATED] Check karta hai ki diya gaya slot lecture place karne ke liye valid hai ya nahi.
 * Ismein ek naya check shamil kiya gaya hai ki ek hi section mein ek subject ke liye
 * do alag-alag teachers na hon.
 * @param {Array} grid - Timetable grid.
 * @param {object} lecture - Place kiya jaane wala lecture.
 * @param {number} day - Day index.
 * @param {number} period - Period index.
 * @param {object} globalSchedule - Global teacher schedule.
 * @param {object} data - Form data.
 * @returns {boolean} - True agar slot valid hai.
 */
function isValidSlot(grid, lecture, day, period, globalSchedule, data) {
    const {
        periodsPerDay
    } = data;

    // Check all required slots for the lecture's duration
    for (let i = 0; i < lecture.duration; i++) {
        const currentPeriod = period + i;
        if (currentPeriod >= periodsPerDay || grid[currentPeriod][day] !== null) {
            return false; // Slot is out of bounds or already filled
        }
    }

    // Check if the same subject has already been assigned to a different teacher in this section
    if (lecture.subject && lecture.subject.name) {
        const currentSubjectTeacher = grid.flat().find(cell => 
            cell && cell.subject === lecture.subject.name && cell.teacher !== lecture.teacher
        );
        if (currentSubjectTeacher) {
            return false;
        }
    }

    // Consecutive subject check (for non-labs)
    if (!lecture.isLab && !lecture.isFree) {
        const prevPeriod = period > 0 ? grid[period - 1][day] : null;
        if (prevPeriod && !prevPeriod.isBreak && prevPeriod.subject === lecture.subject.name) {
            return false;
        }
    }

    // Teacher clash check
    if (!lecture.isFree) {
        for (let i = 0; i < lecture.duration; i++) {
            if (globalSchedule[`${lecture.teacher}_${day}_${period + i}`]) {
                return false;
            }
        }
    }

    return true;
}

/**
 * [UPDATED] Lecture ko grid mein place karta hai aur global schedule update karta hai.
 * Ab lecture ki duration ko bhi grid cell mein save karta hai.
 */
function placeLecture(grid, lecture, day, period, globalSchedule, sectionNum) {
    if (lecture.isFree) {
        grid[period][day] = {
            subject: '',
            isFree: true,
            duration: 1
        };
        return;
    }

    const baseEntry = {
        subject: typeof lecture.subject === 'object' ? lecture.subject.name : lecture.subject,
        subjectCode: (lecture.subject && lecture.subject.code) || lecture.subjectCode || '',
        teacher: lecture.teacher,
        isLab: lecture.isLab,
        duration: lecture.duration // Store the duration
    };

    for (let i = 0; i < lecture.duration; i++) {
        grid[period + i][day] = {
            ...baseEntry,
            labPart: i + 1
        };
        globalSchedule[`${lecture.teacher}_${day}_${period + i}`] = sectionNum;
    }
}


/**
 * Form submit event ko handle karta hai.
 * @param {Event} event - Form submit event.
 */
function handleTimetableGeneration(event) {
    event.preventDefault();
    const submitBtn = event.target.querySelector('button[type="submit"]');
    setLoadingState(submitBtn, true);

    try {
        const formData = collectFormData();
        if (!formData) {
            setLoadingState(submitBtn, false);
            return;
        }

        const result = generateMultipleSectionTimetables(formData);

        if (result && result.sections && result.sections.length) {
            displayMultipleSectionTimetables(result);
            showToast('Timetable safaltapoorvak ban gaya hai!');
        } else {
            showToast("Timetable nahi banaya ja saka. Kripya input check karein.");
        }
    } catch (err) {
        console.error("Timetable generation mein error:", err);
        showToast('Timetable banate samay ek error aayi.');
    } finally {
        setLoadingState(submitBtn, false);
    }
}

/**
 * Multiple sections ke timetable ko display karta hai.
 * @param {object} data - Sabhi sections ka timetable data.
 */
function displayMultipleSectionTimetables(data) {
    currentTimetableData = data; // Export ke liye data save karta hai.
    const container = document.getElementById('timetableContainer');
    const exportButtons = document.getElementById('exportButtons');
    container.innerHTML = '';
    if (exportButtons) exportButtons.style.display = 'block';

    let html = '<div class="multiple-sections-container">';
    data.sections.forEach((section, index) => {
        html += `
            <div class="section-timetable mb-4">
                <h4 class="section-title mb-3">
                    <i class="fas fa-users me-2"></i>${section.className}
                </h4>
                ${generateTimetableHTML(section)}
            </div>
            ${index < data.sections.length - 1 ? '<hr class="section-divider">' : ''}
        `;
    });
    html += '</div>';
    container.innerHTML = html;
}

/**
 * Ek timetable ka HTML table generate karta hai.
 * @param {object} timetable - Single section ka timetable data.
 * @returns {string} - HTML string.
 */
/**
 * [UPDATED] Ek timetable ka HTML table generate karta hai.
 * Colspan ka sahi istemal karke multi-period lectures ko theek se display karta hai.
 */
function generateTimetableHTML(timetable) {
    const {
        timetableGrid,
        workingDays,
        startTime,
        lectureDuration,
        breakEnabled,
        breakStart,
        breakDurationMinutes,
        periodsPerDay
    } = timetable;
    const daysOfWeek = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].slice(0, workingDays);

    let html = '<div class="table-responsive"><table class="table table-bordered timetable-table">';
    // THEAD Generation
    html += '<thead><tr><th class="day-time-header">DAY \\ TIME</th>';
    let currentTime = new Date(`1970-01-01T${startTime}`);
    for (let period = 0; period < periodsPerDay; period++) {
        const periodStartTime = currentTime.toTimeString().substring(0, 5);
        let duration = lectureDuration;
        if (breakEnabled && period === breakStart) {
            duration = breakDurationMinutes;
        }
        currentTime.setMinutes(currentTime.getMinutes() + duration);
        const periodEndTime = currentTime.toTimeString().substring(0, 5);

        if (breakEnabled && period === breakStart) {
            html += `<th class="break-header">BREAK<br><small>(${periodStartTime}-${periodEndTime})</small></th>`;
        } else {
            html += `<th class="time-header">${periodStartTime}-${periodEndTime}</th>`;
        }
    }
    html += '</tr></thead>';

    // TBODY Generation
    html += '<tbody>';
    daysOfWeek.forEach((dayName, dayIndex) => {
        html += `<tr><td class="day-cell"><strong>${dayName}</strong></td>`;
        for (let period = 0; period < periodsPerDay; period++) {
            const cell = timetableGrid[period][dayIndex];
            
            if (!cell) { // This handles any truly empty/null slots
                html += '<td class="subject-cell empty-cell"><span class="text-muted"></span></td>';
                continue;
            }

            // Skip rendering for the second part of a multi-period lecture
            if (cell.labPart && cell.labPart > 1) {
                continue;
            }

            let cellClass = 'subject-cell';
            let cellContent = '';
            const colspan = cell.duration > 1 ? `colspan="${cell.duration}"` : '';

            if (cell.isFree) {
                cellContent = '<span class="text-muted">Free</span>';
                cellClass += ' empty-cell';
            } else if (cell.isBreak) {
                cellContent = '<strong>BREAK</strong>';
                cellClass += ' break-cell';
            } else {
                cellClass += cell.isLab ? ' lab-cell' : '';
                cellContent = `
                    <strong>${cell.subjectCode || ''}</strong><br>
                    ${cell.subject || ''}<br>
                    <small>${cell.teacher || ''}${cell.isLab ? ' (Lab)' : ''}</small>
                `;
            }
            
            html += `<td class="${cellClass}" ${colspan}>${cellContent}</td>`;
            
            // Advance the loop counter for multi-period lectures
            if (cell.duration > 1) {
                period += cell.duration - 1;
            }
        }
        html += '</tr>';
    });
    html += '</tbody></table></div>';
    
    return html;
}


// Helper functions (UI interaction)

function showToast(message) {
    // Aap yahan ek accha toast notification library (jaise Toastify) use kar sakte hain.
    // Abhi ke liye, main alert ka use kar raha hoon.
    alert(message);
}

function setLoadingState(button, isLoading) {
    if (isLoading) {
        button.disabled = true;
        button.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Generating...';
    } else {
        button.disabled = false;
        button.innerHTML = 'Generate Timetable';
    }
}

/**
 * Timetable ko alag-alag formats mein export karta hai.
 * @param {string} format - 'pdf' ya 'excel'.
 */
function exportTimetable(format) {
    if (!currentTimetableData) {
        showToast('Export karne ke liye koi timetable nahi hai.');
        return;
    }

    if (format === 'pdf') {
        exportToPdf(currentTimetableData);
    } else if (format === 'excel') {
        exportToExcel(currentTimetableData);
    } else {
        showToast('Nirdharit format upalabdha nahi hai.');
    }
}

/**
 * Timetable ko PDF file mein export karta hai.
 * jsPDF aur jspdf-autotable libraries ka use karke.
 * @param {object} data - Timetable ka data.
 */
function exportToPdf(data) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('landscape');

    data.sections.forEach((section, index) => {
        // Har section ke liye naya page
        if (index > 0) {
            doc.addPage();
        }

        const columns = ['DAY / TIME'];
        const periods = [];
        let currentTime = new Date(`1970-01-01T${section.startTime}`);
        for (let i = 0; i < section.periodsPerDay; i++) {
            const start = currentTime.toTimeString().substring(0, 5);
            let duration = section.lectureDuration;
            if (section.breakEnabled && i === section.breakStart) {
                duration = section.breakDurationMinutes;
            }
            currentTime.setMinutes(currentTime.getMinutes() + duration);
            const end = currentTime.toTimeString().substring(0, 5);
            columns.push(`${start}-${end}`);
            periods.push(i);
        }

        const body = [];
        const daysOfWeek = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].slice(0, section.workingDays);

        daysOfWeek.forEach((dayName, dayIndex) => {
            const row = [dayName];
            let periodSkip = 0;
            periods.forEach(periodIndex => {
                const cell = section.timetableGrid[periodIndex][dayIndex];
                
                if (periodSkip > 0) {
                    periodSkip--;
                    return;
                }

                if (!cell || cell.isFree) {
                    row.push('Free Period');
                } else if (cell.isBreak) {
                    row.push('BREAK');
                } else if (cell.duration > 1) {
                    // Multi-period lab subject
                    row.push({
                        content: `${cell.subject} (Lab)\n${cell.teacher}`, // Lab ko subject ke paas le aayein
                        colSpan: cell.duration
                    });
                    periodSkip = cell.duration - 1;
                } else {
                    // Single period subject
                    row.push(`${cell.subject}\n${cell.teacher}`);
                }
            });
            body.push(row);
        });

        // Add table to PDF
        doc.setFontSize(12); // Title font size set karein
        doc.text(`${section.className} Timetable`, 15, 15);
        doc.autoTable({
            head: [columns],
            body: body,
            startY: 20,
            theme: 'grid', // 'grid' theme borders add karega
            styles: {
                fontSize: 8,
                cellPadding: 2,
                overflow: 'linebreak',
                halign: 'center', // Horizontal alignment center
                valign: 'middle' // Vertical alignment middle
            },
            headStyles: {
                fillColor: [22, 160, 133],
                textColor: 255,
                halign: 'center',
                valign: 'middle'
            },
            columnStyles: {
                0: { cellWidth: 25, halign: 'left' } // Day column ko left align rakhein
            }
        });
    });

    doc.save('timetable.pdf');
}

/**
 * Timetable ko Excel file mein export karta hai.
 * HTML table ko data URL mein convert karke download karta hai.
 * @param {object} data - Timetable ka data.
 */
function exportToExcel(data) {
    let excelContent = '';
    data.sections.forEach((section) => {
        // Section title add karein
        excelContent += `<h4>${section.className} Timetable</h4>`;

        // HTML table create karein
        excelContent += generateTimetableHTML(section);
        excelContent += '<br><br>'; // Sections ke beech gap
    });

    const file = new Blob([`<html><head><meta charset='utf-8'></head><body>${excelContent}</body></html>`], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'timetable.xls';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}


// ... baaki puraana code jaisa tha waisa hi rehne dein


// DOMContentLoaded par generator ko initialize karta hai.
document.addEventListener('DOMContentLoaded', () => {
    initializeGenerator('course');
});
