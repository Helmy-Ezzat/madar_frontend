import OfficeAvatar from "@/components/OfficeAvatar";
import { Fragment } from "react";
import TrustSourceFilter from "./TrustSourceFilter";
import { TRUST_OFFICE_LICENSE, TRUST_OFFICE_NAME } from "@/lib/trust-job-display-name";
import FilterAccordion from "./FilterAccordion";
import { getOffices } from '@/services/officeService';
import { getLocations } from '@/services/locationService';
import { getSpecializations } from '@/services/specializationService';
import FilterDrawerSidbar from "./FilterDrawerSidbar";
import FilterCheckbox from "./FilterCheckbox";
import DateFilter from "./DateFilter";
import { FilterCheckboxNavigation } from "./FilterCheckboxNavigation";

export default async function Filters() {
    const [offices, locations, specializations] = await Promise.all([
        getOffices(),
        getLocations(),
        getSpecializations()
    ]);


    return (
        <FilterCheckboxNavigation>
            <FilterDrawerSidbar>
                <FilterAccordion title="تاريخ النشر" defaultOpen={true}>
                    <DateFilter />
                </FilterAccordion>
                <FilterAccordion title="مكاتب إلحاق العمالة" defaultOpen={true}>
                    {offices.map((office) => (
                        <Fragment key={office.name}>
                            <FilterCheckbox
                                label={office.name}
                                leading={<OfficeAvatar name={office.name} identity={office.officeAvatar} className="w-6 text-xs" />}
                                count={office.jobCount}
                                value={office.name}
                                paramName="company"
                                highlightSelection={office.name !== TRUST_OFFICE_NAME}
                            />
                            {office.name === TRUST_OFFICE_NAME && office.license_number === TRUST_OFFICE_LICENSE && <TrustSourceFilter />}
                        </Fragment>
                    ))}
                </FilterAccordion>

                <FilterAccordion title="الدول / المدن">
                    {locations.map((location) => (
                        <FilterCheckbox
                            key={location.name}
                            label={location.name}
                            count={location.count}
                            value={location.name}
                            paramName="location"
                        />
                    ))}
                </FilterAccordion>

                <FilterAccordion title="التخصصات">
                    {specializations.map((spec) => (
                        <FilterCheckbox
                            key={spec.name}
                            label={spec.name}
                            count={spec.count}
                            value={spec.name}
                            paramName="specialization"
                        />
                    ))}
                </FilterAccordion>
            </FilterDrawerSidbar>
        </FilterCheckboxNavigation>
    );
}