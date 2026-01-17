import React, { useEffect, useState } from "react";
import { v4 as uuidv4 } from "uuid";

type DefaultComponentProps = {
    children?: React.ReactNode;
    model?: any;
};
export function DefaultAppComponent(props: DefaultComponentProps) {
    const [, setState] = useState(uuidv4());

    useEffect(() => {
        props.model?.addComponentUpdateListener(() => {
            setState(uuidv4());
        });
    }, [props.model]);

    return (
        <div>
            <div className={"container-fluid"}>
                <div className={"row"}>
                    <div style={{ display: 'flex', gap: '60px' }}>
                        <div>
                            <div>Current Score: {props.model?.score}</div>
                            <div>High Score: {props.model?.maxScore}</div>
                        </div>
                        <div>
                            <div>Current Distance: {props.model?.distance}</div>
                            <div>Furthest Distance: {props.model?.maxDistance}</div>
                        </div>
                    </div>
                    {props.children}
                </div>
            </div>
        </div>
    );
}
