import { useState } from "react";
import { useClient, useFormContext } from "../../context/hooks";
import styles from "./steps.module.css";
import Pill from "../generic/Pill";
import TextInput from "../generic/TextInput";
import StepTemplate from "./StepTemplate";
import { ListItem, UNKNOWN_BRAND_ID } from "@/models/Form";

// Pills shown before the customer searches.
const QUICK_PICK_COUNT = 8;

const UNKNOWN_BRAND: ListItem = { id: UNKNOWN_BRAND_ID, label: "Not Sure" };

const BrandSelection = () => {
    const { brands: companyBrands, symptoms } = useClient();
    const { form, dispatch } = useFormContext();
    const repair = form.repairs.find((r) => r.id === form.cursor.repairId);
    const [search, setSearch] = useState<string>("");

    // Real Brand rows (system + this company's), so the id saved on the
    // repair is one the booking API accepts. "Not Sure" is always last.
    const options: ListItem[] = [
        ...companyBrands.map((b) => ({ id: b.id, label: b.name })),
        UNKNOWN_BRAND,
    ];
    const quickPicks = [
        ...options.filter((o) => o !== UNKNOWN_BRAND).slice(0, QUICK_PICK_COUNT),
        UNKNOWN_BRAND,
    ];

    if (!repair) {
        return <div>Please go back and select an item to repair</div>;
    }

    const handleBrandClick = (id?: string) => {
        // Brand-specific symptoms picked for a previous brand no longer
        // apply (and the booking API would reject them).
        const keptSymptoms = repair.symptoms.filter((symptomId) => {
            const symptom = symptoms.find((s) => s.id === symptomId);
            return !symptom?.brand_id || symptom.brand_id === id;
        });
        dispatch({
            type: "update_repair",
            repair: { ...repair, brandId: id, symptoms: keptSymptoms },
        });
    };
    const triggerNextPage = () => {
        dispatch({ type: "next_step" });
    };

    const selectedBrand = options.find((o) => o.id === repair.brandId);
    const brands = search
        ? options.filter(
              (o) =>
                  o.label
                      .toLocaleLowerCase()
                      .includes(search.toLocaleLowerCase()) &&
                  o.id !== repair.brandId,
          )
        : [];

    return (
        <StepTemplate
            title={`What's the brand of your ${repair.name.toLocaleLowerCase()}?`}
        >
            <TextInput
                value={search ?? ""}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search brands"
            ></TextInput>
            {search || selectedBrand ? (
                <div className={styles.brandList} style={{ marginTop: 5 }}>
                    {selectedBrand && (
                        <div
                            onClick={() => handleBrandClick(undefined)}
                            className={`${styles.listItem} ${styles.selected}`}
                        >
                            {selectedBrand.label}
                        </div>
                    )}
                    {brands.map((b) => {
                        return (
                            <div
                                onClick={() => {
                                    handleBrandClick(b.id);
                                }}
                                className={`${styles.listItem} ${
                                    repair.brandId === b.id
                                        ? styles.selected
                                        : ""
                                }`}
                                key={b.id}
                            >
                                {b.label}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <>
                    <h4
                        className={styles.muteText}
                        style={{ fontWeight: 600, fontSize: ".75rem" }}
                    >
                        {"Popular Brands".toUpperCase()}
                    </h4>
                    <div className={styles.flexWrapContainer}>
                        {quickPicks.map((o) => {
                            return (
                                <Pill
                                    key={o.id}
                                    id={o.id}
                                    onClick={() => {
                                        handleBrandClick(o.id);
                                        triggerNextPage();
                                    }}
                                >
                                    {o.label}
                                </Pill>
                            );
                        })}
                    </div>
                </>
            )}
        </StepTemplate>
    );
};

export default BrandSelection;
