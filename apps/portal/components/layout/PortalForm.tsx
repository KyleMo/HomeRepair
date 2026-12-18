import { useClient, useFormContext } from "@/context/hooks";
import Header from "./Header";
import Footer from "./Footer";
import PortalError from "./PortalError";
import { allSteps } from "../steps/registry";

const PortalForm = () => {
    const { form } = useFormContext();
    const { company } = useClient();
    const step = allSteps[form.cursor.stepId];

    // Any step can dispatch set_error (e.g. availability failed to load); the
    // header stays so the customer can still close the modal.
    if (form.error || !step) {
        if (!step) console.error("[portal] unknown step", form.cursor.stepId);
        return (
            <>
                <Header progress={form.progress} />
                <PortalError phone={company.phone} />
            </>
        );
    }
    return (
        <>
            <Header progress={form.progress} />
            <step.Component />
            {step.hasFooter && <Footer />}
            <div
                style={{
                    position: "fixed",
                    fontSize: 10,
                    marginLeft: 10,
                    bottom: 5,
                    left: 5,
                }}
            >
                Powered by DoorStep
            </div>
        </>
    );
};

export default PortalForm;
