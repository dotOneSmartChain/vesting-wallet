import { Contract, Interface, Result, EventLog } from 'ethers';

// Type definitions
interface ParsedEvent {
    name: string;
    values: any;
}

interface TransferEvent {
    from: string;
    to: string;
    value: bigint;
}

interface ErrorResponse {
    error: string;
}

/**
 * Parse all events from transaction logs
 */
async function eventOf(
    contract: Contract,
    tx: any
): Promise<ParsedEvent[] | ErrorResponse> {
    try {
        const events = tx.logs
            .map((log: any) => {
                try {
                    return contract.interface.parseLog(log);
                } catch (e) {
                    return null;
                }
            })
            .filter((log: EventLog | null): log is EventLog => log !== null);

        const parsedEvents: ParsedEvent[] = events.map((e: EventLog) => ({
            name: e.eventName,  // ✅ Changed from e.name
            values: e.args,
        }));

        return parsedEvents;
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error(`Error in eventOf():\n ${errorMessage}`);
        return {
            error: `Error in eventOf():\n ${errorMessage}`,
        };
    }
}

/**
 * Parse Transfer event from raw log data
 */
async function transfer(
    logData: string,
    topics: string[]
): Promise<TransferEvent | ErrorResponse> {
    try {
        const abi = [
            "event Transfer(address indexed from, address indexed to, uint256 value)",
        ];

        const iface = new Interface(abi);
        const parsedLog = iface.parseLog({ data: logData, topics });

        if (!parsedLog) {
            throw new Error("Failed to parse log");
        }

        return {
            from: parsedLog.args[0] as string,
            to: parsedLog.args[1] as string,
            value: parsedLog.args[2] as bigint,
        };
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error(`Error in transfer():\n ${errorMessage}`);
        return {
            error: `Error in transfer():\n ${errorMessage}`,
        };
    }
}

export { eventOf, transfer };
export type { ParsedEvent, TransferEvent, ErrorResponse };
